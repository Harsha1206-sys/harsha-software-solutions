# Ghar Ka Khana - Cloud Kitchen Application

## Original Problem Statement
Build a cloud kitchen application and website for running a home kitchen with snacks and home-cooked meals.

## Architecture
- **Backend**: FastAPI (Python) + MongoDB
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Payment**: Stripe (test key) + Cash on Delivery
- **Auth**: JWT with httpOnly cookies (customer + admin roles)

## User Personas
1. **Customer**: Browse menu, add to cart, place orders, track orders, leave reviews
2. **Admin/Owner**: Manage menu, orders, delivery zones, view analytics

## Core Requirements
- Online menu with food ordering
- Order management dashboard for admin
- Delivery zone/area management
- Customer reviews & ratings
- Stripe + COD payment
- Customer + Admin auth

## What's Been Implemented (Apr 6, 2026)
- Full backend with all CRUD APIs
- JWT auth with cookie-based sessions
- Stripe checkout integration
- Admin seeding with 4 categories, 11 menu items, 3 delivery zones
- Beautiful landing page with hero section
- Menu page with category filtering and search
- Cart page with checkout (Stripe + COD)
- Customer dashboard with order tracking
- Admin dashboard with orders, menu, zones, reviews management
- Responsive design with Organic & Earthy theme

## P0/P1/P2 Features Remaining
### P0 (Critical)
- All core features implemented

### P1 (Important)
- Razorpay integration (needs user API keys)
- Order notifications/alerts for admin
- Image upload for menu items

### P2 (Nice to have)
- Customer profile management
- Promotional offers/coupons
- Analytics charts on admin dashboard
- SMS/Email notifications for order updates
- Favorite items for customers

## Next Tasks
1. Add Razorpay payment when user provides keys
2. Add order notifications
3. Image upload for menu items
4. Customer profile management
