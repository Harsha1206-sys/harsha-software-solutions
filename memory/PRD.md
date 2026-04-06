# Ghar Ka Khana - Cloud Kitchen Application

## Original Problem Statement
Build a cloud kitchen application for running a home kitchen in Guntur & Krishna districts, Andhra Pradesh, India. Currency: INR. Food: Tiffins, Lunch, Dinner items with profitable pricing.

## Architecture
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Payment**: Stripe (INR) + Cash on Delivery
- **Auth**: JWT with httpOnly cookies

## What's Been Implemented (Apr 6, 2026)
- 33 menu items across 4 categories (Tiffins, Lunch, Dinner, Snacks & Beverages)
- INR (₹) pricing throughout (₹15 - ₹150)
- Delivery zones: Guntur City, Vijayawada City, Nearby Areas, Outskirts
- Stripe (INR) + COD payment
- Admin dashboard with order management, menu CRUD, zones, reviews
- Customer ordering flow with cart and order tracking
- Beautiful Organic & Earthy theme with food imagery

## P1 Remaining
- Razorpay integration (needs API keys)
- Order notifications for admin
- Image upload for menu items
- Promotional coupons system

## P2 Remaining
- Customer profile management
- Analytics charts
- SMS/WhatsApp notifications
