# Ghar Ka Khana - Cloud Kitchen Application

## Original Problem Statement
Cloud kitchen app for Guntur & Krishna districts, Andhra Pradesh. INR pricing. Tiffins, Lunch, Dinner items. Delivery partner management system.

## Architecture
- **Backend**: FastAPI + MongoDB
- **Frontend**: React + Tailwind + Shadcn UI
- **Payment**: Stripe (INR) + Cash on Delivery
- **Auth**: JWT httpOnly cookies (customer, admin, delivery roles)

## What's Been Implemented (Apr 6, 2026)
- 33 menu items (Tiffins/Lunch/Dinner/Snacks) with INR pricing ₹15-₹150
- Guntur/Krishna delivery zones (4 zones)
- Complete delivery partner system:
  - Registration with name, phone, vehicle type
  - Dashboard with available orders, my orders, history, earnings
  - Pick orders, update status (picked up → out for delivery → delivered)
  - Google Maps directions to delivery address
  - Earnings tracking (per delivery + daily + total)
- Admin delivery management:
  - Assign delivery partners to orders
  - View all registered partners
  - Delivery partner stats in dashboard
- Customer can see delivery partner info on orders
- Stripe (INR) + COD payment

## P1 Remaining
- Razorpay integration
- Real-time location tracking for delivery
- WhatsApp order notifications

## P2 Remaining
- Customer profile management
- Promotional coupons
- Analytics charts
- SMS notifications
