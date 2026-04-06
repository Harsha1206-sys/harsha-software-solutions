from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import bcrypt
import jwt
import uuid
import secrets
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
from datetime import datetime, timezone, timedelta
from bson import ObjectId
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionRequest
)

# Config
JWT_ALGORITHM = "HS256"
ROOT_DIR = Path(__file__).parent

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ===================== AUTH HELPERS =====================

def get_jwt_secret():
    return os.environ["JWT_SECRET"]

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email, "exp": datetime.now(timezone.utc) + timedelta(minutes=60), "type": "access"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def set_auth_cookies(response: Response, access_token: str, refresh_token: str):
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(request: Request) -> dict:
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

async def get_delivery_user(request: Request) -> dict:
    user = await get_current_user(request)
    if user.get("role") != "delivery":
        raise HTTPException(status_code=403, detail="Delivery partner access required")
    return user

async def check_brute_force(identifier: str):
    record = await db.login_attempts.find_one({"identifier": identifier})
    if record and record.get("attempts", 0) >= 5:
        lockout_until = record.get("lockout_until")
        if lockout_until and datetime.now(timezone.utc) < datetime.fromisoformat(lockout_until):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")
        else:
            await db.login_attempts.delete_one({"identifier": identifier})

async def record_failed_login(identifier: str):
    record = await db.login_attempts.find_one({"identifier": identifier})
    if record:
        attempts = record.get("attempts", 0) + 1
        update = {"$set": {"attempts": attempts, "updated_at": datetime.now(timezone.utc).isoformat()}}
        if attempts >= 5:
            update["$set"]["lockout_until"] = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
        await db.login_attempts.update_one({"identifier": identifier}, update)
    else:
        await db.login_attempts.insert_one({
            "identifier": identifier, "attempts": 1,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        })

# ===================== PYDANTIC MODELS =====================

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    phone: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str

class MenuItemCreate(BaseModel):
    name: str
    description: str
    price: float
    category_id: str
    image_url: Optional[str] = ""
    is_available: bool = True
    is_veg: bool = True
    prep_time: int = 20

class MenuItemUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    category_id: Optional[str] = None
    image_url: Optional[str] = None
    is_available: Optional[bool] = None
    is_veg: Optional[bool] = None
    prep_time: Optional[int] = None

class CategoryCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    image_url: Optional[str] = ""

class OrderItemInput(BaseModel):
    item_id: str
    quantity: int

class OrderCreate(BaseModel):
    items: List[OrderItemInput]
    delivery_address: str
    delivery_phone: str
    delivery_zone_id: Optional[str] = None
    payment_method: str = "cod"
    notes: Optional[str] = ""
    origin_url: Optional[str] = None

class OrderStatusUpdate(BaseModel):
    order_status: str

class DeliveryRegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    phone: str
    vehicle_type: str = "bike"

class AssignDeliveryRequest(BaseModel):
    delivery_partner_id: str

class ReviewCreate(BaseModel):
    item_id: str
    rating: int
    comment: Optional[str] = ""

class DeliveryZoneCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    delivery_fee: float = 0.0
    min_order: float = 0.0
    is_active: bool = True

class DeliveryZoneUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    delivery_fee: Optional[float] = None
    min_order: Optional[float] = None
    is_active: Optional[bool] = None

# ===================== AUTH ROUTES =====================

@api_router.post("/auth/register")
async def register(request: Request, response: Response, body: RegisterRequest):
    email = body.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(body.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": body.name,
        "phone": body.phone or "",
        "role": "customer",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    return {"_id": user_id, "email": email, "name": body.name, "phone": body.phone or "", "role": "customer"}

@api_router.post("/auth/login")
async def login(request: Request, response: Response, body: LoginRequest):
    email = body.email.lower().strip()
    client_ip = request.client.host if request.client else "unknown"
    identifier = f"{client_ip}:{email}"
    await check_brute_force(identifier)
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        await record_failed_login(identifier)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    await db.login_attempts.delete_one({"identifier": identifier})
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    return {"_id": user_id, "email": user["email"], "name": user.get("name", ""), "phone": user.get("phone", ""), "role": user.get("role", "customer")}

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user_id = str(user["_id"])
        access_token = create_access_token(user_id, user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

@api_router.post("/auth/register-delivery")
async def register_delivery(request: Request, response: Response, body: DeliveryRegisterRequest):
    email = body.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed = hash_password(body.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": body.name,
        "phone": body.phone,
        "role": "delivery",
        "vehicle_type": body.vehicle_type,
        "is_available": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    set_auth_cookies(response, access_token, refresh_token)
    return {"_id": user_id, "email": email, "name": body.name, "phone": body.phone, "role": "delivery", "vehicle_type": body.vehicle_type}

# ===================== CATEGORIES ROUTES =====================

@api_router.get("/categories")
async def get_categories():
    cats = await db.categories.find({}, {"_id": 0}).to_list(100)
    return cats

@api_router.post("/categories")
async def create_category(request: Request, body: CategoryCreate):
    await get_admin_user(request)
    cat = {
        "id": str(uuid.uuid4()),
        "name": body.name,
        "description": body.description,
        "image_url": body.image_url,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.categories.insert_one({**cat})
    return cat

@api_router.delete("/categories/{cat_id}")
async def delete_category(request: Request, cat_id: str):
    await get_admin_user(request)
    result = await db.categories.delete_one({"id": cat_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Category not found")
    return {"message": "Category deleted"}

# ===================== MENU ROUTES =====================

@api_router.get("/menu")
async def get_menu(category_id: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category_id:
        query["category_id"] = category_id
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    items = await db.menu_items.find(query, {"_id": 0}).to_list(200)
    return items

@api_router.get("/menu/{item_id}")
async def get_menu_item(item_id: str):
    item = await db.menu_items.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@api_router.post("/menu")
async def create_menu_item(request: Request, body: MenuItemCreate):
    await get_admin_user(request)
    item = {
        "id": str(uuid.uuid4()),
        "name": body.name,
        "description": body.description,
        "price": body.price,
        "category_id": body.category_id,
        "image_url": body.image_url or "",
        "is_available": body.is_available,
        "is_veg": body.is_veg,
        "prep_time": body.prep_time,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.menu_items.insert_one({**item})
    return item

@api_router.put("/menu/{item_id}")
async def update_menu_item(request: Request, item_id: str, body: MenuItemUpdate):
    await get_admin_user(request)
    update_data = {k: v for k, v in body.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.menu_items.update_one({"id": item_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    updated = await db.menu_items.find_one({"id": item_id}, {"_id": 0})
    return updated

@api_router.delete("/menu/{item_id}")
async def delete_menu_item(request: Request, item_id: str):
    await get_admin_user(request)
    result = await db.menu_items.delete_one({"id": item_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item deleted"}

# ===================== ORDER ROUTES =====================

@api_router.post("/orders")
async def create_order(request: Request, body: OrderCreate):
    user = await get_current_user(request)
    items = []
    subtotal = 0.0
    # Batch fetch all menu items to avoid N+1 queries
    item_ids = [oi.item_id for oi in body.items]
    menu_items_cursor = db.menu_items.find({"id": {"$in": item_ids}}, {"_id": 0})
    menu_items_dict = {item["id"]: item for item in await menu_items_cursor.to_list(len(item_ids))}
    for oi in body.items:
        menu_item = menu_items_dict.get(oi.item_id)
        if not menu_item:
            raise HTTPException(status_code=404, detail=f"Item {oi.item_id} not found")
        if not menu_item.get("is_available", True):
            raise HTTPException(status_code=400, detail=f"{menu_item['name']} is not available")
        line_total = round(menu_item["price"] * oi.quantity, 2)
        subtotal += line_total
        items.append({
            "item_id": oi.item_id,
            "name": menu_item["name"],
            "price": menu_item["price"],
            "quantity": oi.quantity,
            "line_total": line_total
        })

    delivery_fee = 0.0
    if body.delivery_zone_id:
        zone = await db.delivery_zones.find_one({"id": body.delivery_zone_id}, {"_id": 0})
        if zone and zone.get("is_active"):
            delivery_fee = zone.get("delivery_fee", 0.0)
            if subtotal < zone.get("min_order", 0):
                raise HTTPException(status_code=400, detail=f"Minimum order for this zone is \u20B9{zone['min_order']}")

    total_amount = round(subtotal + delivery_fee, 2)
    order_id = str(uuid.uuid4())

    order = {
        "id": order_id,
        "user_id": str(user["_id"]),
        "user_email": user["email"],
        "user_name": user.get("name", ""),
        "items": items,
        "subtotal": subtotal,
        "delivery_fee": delivery_fee,
        "total_amount": total_amount,
        "payment_method": body.payment_method,
        "payment_status": "cod_pending" if body.payment_method == "cod" else "pending",
        "payment_session_id": None,
        "order_status": "placed",
        "delivery_address": body.delivery_address,
        "delivery_phone": body.delivery_phone,
        "delivery_zone_id": body.delivery_zone_id,
        "notes": body.notes or "",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }

    checkout_url = None
    if body.payment_method == "stripe":
        try:
            host_url = body.origin_url or str(request.base_url).rstrip("/")
            success_url = f"{host_url}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}"
            cancel_url = f"{host_url}/cart"
            stripe_api_key = os.environ.get("STRIPE_API_KEY")
            webhook_url = f"{str(request.base_url).rstrip('/')}/api/webhook/stripe"
            stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
            checkout_request = CheckoutSessionRequest(
                amount=float(total_amount),
                currency="inr",
                success_url=success_url,
                cancel_url=cancel_url,
                metadata={"order_id": order_id, "user_id": str(user["_id"])}
            )
            session = await stripe_checkout.create_checkout_session(checkout_request)
            order["payment_session_id"] = session.session_id
            checkout_url = session.url
            await db.payment_transactions.insert_one({
                "id": str(uuid.uuid4()),
                "order_id": order_id,
                "user_id": str(user["_id"]),
                "amount": float(total_amount),
                "currency": "inr",
                "session_id": session.session_id,
                "payment_status": "initiated",
                "metadata": {"order_id": order_id},
                "created_at": datetime.now(timezone.utc).isoformat(),
                "updated_at": datetime.now(timezone.utc).isoformat()
            })
        except Exception as e:
            logger.error(f"Stripe error: {e}")
            raise HTTPException(status_code=500, detail="Payment initialization failed")

    await db.orders.insert_one({**order})
    result = {k: v for k, v in order.items()}
    if checkout_url:
        result["checkout_url"] = checkout_url
    return result

@api_router.get("/orders")
async def get_user_orders(request: Request):
    user = await get_current_user(request)
    orders = await db.orders.find({"user_id": str(user["_id"])}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/all")
async def get_all_orders(request: Request, status: Optional[str] = None):
    await get_admin_user(request)
    query = {}
    if status:
        query["order_status"] = status
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return orders

@api_router.put("/orders/{order_id}/status")
async def update_order_status(request: Request, order_id: str, body: OrderStatusUpdate):
    await get_admin_user(request)
    valid_statuses = ["placed", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "cancelled"]
    if body.order_status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    result = await db.orders.update_one(
        {"id": order_id},
        {"$set": {"order_status": body.order_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return updated

# ===================== PAYMENT ROUTES =====================

@api_router.get("/payments/status/{session_id}")
async def get_payment_status(request: Request, session_id: str):
    try:
        stripe_api_key = os.environ.get("STRIPE_API_KEY")
        host_url = str(request.base_url).rstrip("/")
        webhook_url = f"{host_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
        status = await stripe_checkout.get_checkout_status(session_id)
        tx = await db.payment_transactions.find_one({"session_id": session_id})
        if tx:
            already_processed = tx.get("payment_status") == "paid"
            if not already_processed:
                new_status = "paid" if status.payment_status == "paid" else status.payment_status
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"payment_status": new_status, "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
                if new_status == "paid":
                    await db.orders.update_one(
                        {"payment_session_id": session_id},
                        {"$set": {"payment_status": "paid", "order_status": "confirmed", "updated_at": datetime.now(timezone.utc).isoformat()}}
                    )
        return {"status": status.status, "payment_status": status.payment_status, "amount_total": status.amount_total, "currency": status.currency}
    except Exception as e:
        logger.error(f"Payment status error: {e}")
        raise HTTPException(status_code=500, detail="Failed to check payment status")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    try:
        body = await request.body()
        stripe_api_key = os.environ.get("STRIPE_API_KEY")
        host_url = str(request.base_url).rstrip("/")
        webhook_url = f"{host_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=stripe_api_key, webhook_url=webhook_url)
        signature = request.headers.get("Stripe-Signature", "")
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        if webhook_response.payment_status == "paid":
            session_id = webhook_response.session_id
            tx = await db.payment_transactions.find_one({"session_id": session_id})
            if tx and tx.get("payment_status") != "paid":
                await db.payment_transactions.update_one(
                    {"session_id": session_id},
                    {"$set": {"payment_status": "paid", "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
                await db.orders.update_one(
                    {"payment_session_id": session_id},
                    {"$set": {"payment_status": "paid", "order_status": "confirmed", "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
        return {"status": "processed"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error"}

# ===================== REVIEW ROUTES =====================

@api_router.post("/reviews")
async def create_review(request: Request, body: ReviewCreate):
    user = await get_current_user(request)
    if body.rating < 1 or body.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be 1-5")
    item = await db.menu_items.find_one({"id": body.item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    review = {
        "id": str(uuid.uuid4()),
        "user_id": str(user["_id"]),
        "user_name": user.get("name", "Anonymous"),
        "item_id": body.item_id,
        "rating": body.rating,
        "comment": body.comment or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.reviews.insert_one({**review})
    return review

@api_router.get("/reviews/{item_id}")
async def get_reviews(item_id: str):
    reviews = await db.reviews.find({"item_id": item_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return reviews

@api_router.get("/reviews")
async def get_all_reviews(request: Request):
    await get_admin_user(request)
    reviews = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return reviews

# ===================== DELIVERY ZONE ROUTES =====================

@api_router.get("/delivery-zones")
async def get_delivery_zones():
    zones = await db.delivery_zones.find({}, {"_id": 0}).to_list(50)
    return zones

@api_router.post("/delivery-zones")
async def create_delivery_zone(request: Request, body: DeliveryZoneCreate):
    await get_admin_user(request)
    zone = {
        "id": str(uuid.uuid4()),
        "name": body.name,
        "description": body.description,
        "delivery_fee": body.delivery_fee,
        "min_order": body.min_order,
        "is_active": body.is_active,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.delivery_zones.insert_one({**zone})
    return zone

@api_router.put("/delivery-zones/{zone_id}")
async def update_delivery_zone(request: Request, zone_id: str, body: DeliveryZoneUpdate):
    await get_admin_user(request)
    update_data = {k: v for k, v in body.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")
    result = await db.delivery_zones.update_one({"id": zone_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Zone not found")
    updated = await db.delivery_zones.find_one({"id": zone_id}, {"_id": 0})
    return updated

@api_router.delete("/delivery-zones/{zone_id}")
async def delete_delivery_zone(request: Request, zone_id: str):
    await get_admin_user(request)
    result = await db.delivery_zones.delete_one({"id": zone_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Zone not found")
    return {"message": "Zone deleted"}

# ===================== ADMIN STATS =====================

@api_router.get("/admin/stats")
async def get_admin_stats(request: Request):
    await get_admin_user(request)
    total_orders = await db.orders.count_documents({})
    pending_orders = await db.orders.count_documents({"order_status": {"$in": ["placed", "confirmed", "preparing"]}})
    delivered_orders = await db.orders.count_documents({"order_status": "delivered"})
    total_customers = await db.users.count_documents({"role": "customer"})
    total_menu_items = await db.menu_items.count_documents({})
    pipeline = [{"$match": {"payment_status": {"$in": ["paid", "cod_pending"]}}}, {"$group": {"_id": None, "total": {"$sum": "$total_amount"}}}]
    revenue_result = await db.orders.aggregate(pipeline).to_list(1)
    total_revenue = revenue_result[0]["total"] if revenue_result else 0
    recent_orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(5)
    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "delivered_orders": delivered_orders,
        "total_customers": total_customers,
        "total_menu_items": total_menu_items,
        "total_revenue": round(total_revenue, 2),
        "recent_orders": recent_orders,
        "total_delivery_partners": await db.users.count_documents({"role": "delivery"})
    }

# ===================== DELIVERY PARTNER ROUTES =====================

@api_router.get("/delivery/available-orders")
async def get_available_orders(request: Request):
    user = await get_delivery_user(request)
    orders = await db.orders.find({
        "order_status": {"$in": ["confirmed", "preparing", "ready"]},
        "$or": [{"delivery_partner_id": None}, {"delivery_partner_id": ""}]
    }, {"_id": 0}).sort("created_at", -1).to_list(50)
    return orders

@api_router.get("/delivery/my-orders")
async def get_my_delivery_orders(request: Request):
    user = await get_delivery_user(request)
    orders = await db.orders.find({
        "delivery_partner_id": str(user["_id"]),
        "order_status": {"$nin": ["delivered", "cancelled"]}
    }, {"_id": 0}).sort("created_at", -1).to_list(50)
    return orders

@api_router.post("/delivery/pick-order/{order_id}")
async def pick_order(request: Request, order_id: str):
    user = await get_delivery_user(request)
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.get("delivery_partner_id") and order["delivery_partner_id"] != str(user["_id"]):
        raise HTTPException(status_code=400, detail="Order already assigned to another partner")
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_partner_id": str(user["_id"]),
            "delivery_partner_name": user.get("name", ""),
            "delivery_partner_phone": user.get("phone", ""),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return updated

@api_router.put("/delivery/update-status/{order_id}")
async def update_delivery_status(request: Request, order_id: str, body: OrderStatusUpdate):
    user = await get_delivery_user(request)
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.get("delivery_partner_id") != str(user["_id"]):
        raise HTTPException(status_code=403, detail="Not assigned to you")
    valid = ["out_for_delivery", "delivered"]
    if body.order_status not in valid:
        raise HTTPException(status_code=400, detail=f"Delivery partner can set: {valid}")
    update = {"order_status": body.order_status, "updated_at": datetime.now(timezone.utc).isoformat()}
    if body.order_status == "out_for_delivery":
        update["picked_up_at"] = datetime.now(timezone.utc).isoformat()
    elif body.order_status == "delivered":
        update["delivered_at"] = datetime.now(timezone.utc).isoformat()
        earning_amount = order.get("delivery_fee", 0)
        if earning_amount <= 0:
            earning_amount = 20.0
        await db.delivery_earnings.insert_one({
            "id": str(uuid.uuid4()),
            "delivery_partner_id": str(user["_id"]),
            "order_id": order_id,
            "amount": earning_amount,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    await db.orders.update_one({"id": order_id}, {"$set": update})
    updated = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return updated

@api_router.get("/delivery/earnings")
async def get_delivery_earnings(request: Request):
    user = await get_delivery_user(request)
    uid = str(user["_id"])
    total_agg = await db.delivery_earnings.aggregate([
        {"$match": {"delivery_partner_id": uid}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    today_str = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    today_agg = await db.delivery_earnings.aggregate([
        {"$match": {"delivery_partner_id": uid, "created_at": {"$gte": today_str}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]).to_list(1)
    total_deliveries = await db.delivery_earnings.count_documents({"delivery_partner_id": uid})
    active_orders = await db.orders.count_documents({
        "delivery_partner_id": uid,
        "order_status": {"$in": ["confirmed", "preparing", "ready", "out_for_delivery"]}
    })
    return {
        "total_earnings": total_agg[0]["total"] if total_agg else 0,
        "today_earnings": today_agg[0]["total"] if today_agg else 0,
        "total_deliveries": total_deliveries,
        "active_orders": active_orders
    }

@api_router.get("/delivery/history")
async def get_delivery_history(request: Request):
    user = await get_delivery_user(request)
    orders = await db.orders.find({
        "delivery_partner_id": str(user["_id"]),
        "order_status": "delivered"
    }, {"_id": 0}).sort("delivered_at", -1).to_list(100)
    return orders

# ===================== ADMIN DELIVERY MANAGEMENT =====================

@api_router.get("/admin/delivery-partners")
async def get_delivery_partners(request: Request):
    await get_admin_user(request)
    partners = []
    async for p in db.users.find({"role": "delivery"}):
        partners.append({
            "id": str(p["_id"]),
            "name": p.get("name", ""),
            "email": p.get("email", ""),
            "phone": p.get("phone", ""),
            "vehicle_type": p.get("vehicle_type", "bike"),
            "is_available": p.get("is_available", True),
            "created_at": p.get("created_at", "")
        })
    return partners

@api_router.put("/admin/assign-delivery/{order_id}")
async def admin_assign_delivery(request: Request, order_id: str, body: AssignDeliveryRequest):
    await get_admin_user(request)
    partner = await db.users.find_one({"_id": ObjectId(body.delivery_partner_id), "role": "delivery"})
    if not partner:
        raise HTTPException(status_code=404, detail="Delivery partner not found")
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_partner_id": str(partner["_id"]),
            "delivery_partner_name": partner.get("name", ""),
            "delivery_partner_phone": partner.get("phone", ""),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    return {"message": f"Assigned to {partner.get('name', '')}"}

# ===================== INCLUDE ROUTER & MIDDLEWARE =====================

app.include_router(api_router)

cors_origins = os.environ.get("CORS_ORIGINS", "*")
parsed_origins = cors_origins.split(",") if cors_origins != "*" else ["*"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=parsed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ===================== STARTUP: SEED DATA & INDEXES =====================

@app.on_event("startup")
async def startup():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    await db.menu_items.create_index("category_id")
    await db.orders.create_index("user_id")
    await db.reviews.create_index("item_id")

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@homekitchen.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Kitchen Owner",
            "phone": "",
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user seeded: {admin_email}")
    elif not verify_password(admin_password, existing_admin["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    # Seed categories
    cat_count = await db.categories.count_documents({})
    if cat_count == 0:
        ts = datetime.now(timezone.utc).isoformat()
        cats = [
            {"id": "cat-tiffins", "name": "Tiffins", "description": "Fresh breakfast items - Idli, Dosa, Pesarattu & more", "image_url": "https://images.unsplash.com/photo-1668236499396-a62d2d1cb0cf?w=400", "created_at": ts},
            {"id": "cat-lunch", "name": "Lunch", "description": "Hearty meals - Biryani, Thali, Rice & Curry", "image_url": "https://images.unsplash.com/photo-1756821753226-c0fc88056cf7?w=400", "created_at": ts},
            {"id": "cat-dinner", "name": "Dinner", "description": "Light & filling dinners - Chapati, Fried Rice, Noodles", "image_url": "https://images.unsplash.com/photo-1606222651797-dc3116801261?w=400", "created_at": ts},
            {"id": "cat-snacks", "name": "Snacks & Beverages", "description": "Samosa, Bajji, Chai & refreshing drinks", "image_url": "https://images.unsplash.com/photo-1730191843435-073792ba22bc?w=400", "created_at": ts},
        ]
        await db.categories.insert_many(cats)
        logger.info("Categories seeded")

    # Seed menu items
    item_count = await db.menu_items.count_documents({})
    if item_count == 0:
        ts = datetime.now(timezone.utc).isoformat()
        items = [
            # === TIFFINS (Breakfast) ===
            {"id": str(uuid.uuid4()), "name": "Idli (4 pcs)", "description": "Soft steamed rice cakes served with sambar and coconut chutney", "price": 30.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1668236499396-a62d2d1cb0cf?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Plain Dosa", "description": "Crispy golden rice & lentil crepe with chutneys and sambar", "price": 40.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1743517894265-c86ab035adef?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Masala Dosa", "description": "Crispy dosa stuffed with spiced potato filling, served with chutneys", "price": 50.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1743615467204-8fdaa85ff2db?w=400", "is_available": True, "is_veg": True, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Pesarattu", "description": "Andhra special green moong dal dosa, healthy and protein-rich", "price": 45.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1694849789325-914b71ab4075?w=400", "is_available": True, "is_veg": True, "prep_time": 12, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Upma", "description": "Semolina cooked with vegetables, mustard seeds and curry leaves", "price": 35.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1666251214695-405f673b396a?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Puri with Curry (4 pcs)", "description": "Fluffy deep-fried bread served with spicy potato curry", "price": 50.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1605719161691-5d9771fc144f?w=400", "is_available": True, "is_veg": True, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Vada (3 pcs)", "description": "Crispy lentil donuts served with sambar and chutney", "price": 35.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1730191843435-073792ba22bc?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Mysore Bajji (5 pcs)", "description": "Spicy gram flour fritters with onions and green chillies", "price": 40.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1730191843435-073792ba22bc?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Poha", "description": "Flattened rice with peanuts, onions, and turmeric - light and tasty", "price": 30.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1742281258189-3b933879867a?w=400", "is_available": True, "is_veg": True, "prep_time": 8, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Rava Dosa", "description": "Instant crispy semolina dosa with onions and green chillies", "price": 50.0, "category_id": "cat-tiffins", "image_url": "https://images.unsplash.com/photo-1708146464361-5c5ce4f9abb6?w=400", "is_available": True, "is_veg": True, "prep_time": 12, "created_at": ts},
            # === LUNCH ===
            {"id": str(uuid.uuid4()), "name": "Rice with Dal", "description": "Steamed rice with home-style dal tadka and pickle", "price": 60.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1756821753226-c0fc88056cf7?w=400", "is_available": True, "is_veg": True, "prep_time": 20, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Sambar Rice", "description": "Tangy lentil-vegetable stew mixed with rice - Andhra comfort food", "price": 70.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1666251214795-a1296307d29c?w=400", "is_available": True, "is_veg": True, "prep_time": 20, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Veg Biryani", "description": "Fragrant basmati rice layered with mixed vegetables and spices", "price": 80.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1599043513900-ed6fe01d3833?w=400", "is_available": True, "is_veg": True, "prep_time": 30, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Chicken Biryani", "description": "Aromatic Guntur-style chicken biryani with boiled egg and raita", "price": 120.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1644677867331-03f28942e35c?w=400", "is_available": True, "is_veg": False, "prep_time": 35, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Mutton Biryani", "description": "Slow-cooked tender mutton with fragrant basmati rice and spices", "price": 150.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1752673508949-f4aeeaef75f0?w=400", "is_available": True, "is_veg": False, "prep_time": 45, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Chicken Curry Rice", "description": "Spicy Andhra chicken curry served with steamed rice and pickle", "price": 100.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1756821753095-64134f5c0c5c?w=400", "is_available": True, "is_veg": False, "prep_time": 25, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Curd Rice", "description": "Cool yogurt rice with tempering - perfect for hot afternoons", "price": 50.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1666251214695-405f673b396a?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Veg Thali", "description": "Complete meal - Rice, dal, sambar, rasam, curry, curd, papad & pickle", "price": 80.0, "category_id": "cat-lunch", "image_url": "https://images.pexels.com/photos/32797056/pexels-photo-32797056.jpeg?auto=compress&cs=tinysrgb&w=400", "is_available": True, "is_veg": True, "prep_time": 25, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Non-Veg Thali", "description": "Full meal with chicken curry, rice, dal, rasam, curd & papad", "price": 120.0, "category_id": "cat-lunch", "image_url": "https://images.pexels.com/photos/36885763/pexels-photo-36885763.jpeg?auto=compress&cs=tinysrgb&w=400", "is_available": True, "is_veg": False, "prep_time": 30, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Pulihora (Tamarind Rice)", "description": "Tangy tamarind rice with peanuts - classic Andhra prasadam", "price": 60.0, "category_id": "cat-lunch", "image_url": "https://images.unsplash.com/photo-1599043513900-ed6fe01d3833?w=400", "is_available": True, "is_veg": True, "prep_time": 15, "created_at": ts},
            # === DINNER ===
            {"id": str(uuid.uuid4()), "name": "Chapati with Curry (4 pcs)", "description": "Soft wheat chapatis served with seasonal vegetable curry", "price": 60.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1606222651797-dc3116801261?w=400", "is_available": True, "is_veg": True, "prep_time": 20, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Veg Fried Rice", "description": "Wok-tossed rice with fresh vegetables and soy sauce", "price": 70.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1701566619911-2dcb1e29b1dc?w=400", "is_available": True, "is_veg": True, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Chicken Fried Rice", "description": "Flavourful fried rice with tender chicken pieces and vegetables", "price": 90.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1664334997118-e1c97d438997?w=400", "is_available": True, "is_veg": False, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Veg Noodles", "description": "Stir-fried noodles with vegetables and Indo-Chinese spices", "price": 60.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1749409247614-ed616a5bf223?w=400", "is_available": True, "is_veg": True, "prep_time": 12, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Chicken Noodles", "description": "Spicy noodles with chicken and vegetables - Indo-Chinese style", "price": 80.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1749409247614-ed616a5bf223?w=400", "is_available": True, "is_veg": False, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Roti with Dal (3 pcs)", "description": "Soft rotis served with homemade dal fry - light dinner option", "price": 50.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400", "is_available": True, "is_veg": True, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Pongal", "description": "Comforting rice & lentil dish with ghee, pepper and cashews", "price": 50.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1739242852991-230bbf77f7eb?w=400", "is_available": True, "is_veg": True, "prep_time": 15, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Egg Fried Rice", "description": "Simple and delicious egg fried rice with spring onions", "price": 70.0, "category_id": "cat-dinner", "image_url": "https://images.unsplash.com/photo-1664334997118-e1c97d438997?w=400", "is_available": True, "is_veg": False, "prep_time": 12, "created_at": ts},
            # === SNACKS & BEVERAGES ===
            {"id": str(uuid.uuid4()), "name": "Samosa (2 pcs)", "description": "Crispy pastry filled with spiced potatoes and peas", "price": 20.0, "category_id": "cat-snacks", "image_url": "https://images.unsplash.com/photo-1730191843435-073792ba22bc?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Mirchi Bajji (4 pcs)", "description": "Guntur special - stuffed green chilli fritters, spicy & crunchy", "price": 30.0, "category_id": "cat-snacks", "image_url": "https://images.unsplash.com/photo-1730191843435-073792ba22bc?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Punugulu (6 pcs)", "description": "Fluffy deep-fried rice batter balls served with chutney", "price": 30.0, "category_id": "cat-snacks", "image_url": "https://images.unsplash.com/photo-1730191843435-073792ba22bc?w=400", "is_available": True, "is_veg": True, "prep_time": 10, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Masala Chai", "description": "Hot and refreshing Andhra-style tea with spices", "price": 15.0, "category_id": "cat-snacks", "image_url": "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400", "is_available": True, "is_veg": True, "prep_time": 5, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Buttermilk (Majjiga)", "description": "Cool spiced buttermilk with curry leaves - perfect summer drink", "price": 15.0, "category_id": "cat-snacks", "image_url": "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400", "is_available": True, "is_veg": True, "prep_time": 5, "created_at": ts},
        ]
        await db.menu_items.insert_many(items)
        logger.info("Menu items seeded")

    # Seed delivery zones - Guntur & Krishna districts
    zone_count = await db.delivery_zones.count_documents({})
    if zone_count == 0:
        ts = datetime.now(timezone.utc).isoformat()
        zones = [
            {"id": str(uuid.uuid4()), "name": "Guntur City (0-5 km)", "description": "Within Guntur city limits", "delivery_fee": 0.0, "min_order": 100.0, "is_active": True, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Vijayawada City (0-5 km)", "description": "Within Vijayawada city limits", "delivery_fee": 0.0, "min_order": 100.0, "is_active": True, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Nearby Areas (5-10 km)", "description": "Mangalagiri, Tadepalli, Tenali, Narasaraopet nearby", "delivery_fee": 30.0, "min_order": 200.0, "is_active": True, "created_at": ts},
            {"id": str(uuid.uuid4()), "name": "Outskirts (10-15 km)", "description": "Ponnur, Sattenapalli, Machilipatnam, Nuzvid, Gudivada", "delivery_fee": 50.0, "min_order": 300.0, "is_active": True, "created_at": ts},
        ]
        await db.delivery_zones.insert_many(zones)
        logger.info("Delivery zones seeded")

    # Write test credentials
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"# Test Credentials\n\n")
        f.write(f"## Admin\n- Email: {admin_email}\n- Password: {admin_password}\n- Role: admin\n\n")
        f.write(f"## Test Customer\n- Email: test@customer.com\n- Password: test123\n- Role: customer\n\n")
        f.write(f"## Auth Endpoints\n- POST /api/auth/register\n- POST /api/auth/login\n- POST /api/auth/logout\n- GET /api/auth/me\n- POST /api/auth/refresh\n")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
