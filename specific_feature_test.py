import requests
import json

def test_specific_features():
    """Test specific features mentioned in the review request"""
    base_url = "https://family-kitchen-hub-1.preview.emergentagent.com/api"
    
    print("🔍 Testing Specific Cloud Kitchen Features")
    print("="*50)
    
    # Test 1: Categories should be 4 specific ones
    print("\n1. Testing Categories...")
    response = requests.get(f"{base_url}/categories")
    if response.status_code == 200:
        categories = response.json()
        print(f"   Found {len(categories)} categories")
        expected_categories = ["Tiffins", "Lunch", "Dinner", "Snacks & Beverages"]
        found_categories = [cat['name'] for cat in categories]
        print(f"   Categories: {found_categories}")
        
        for expected in expected_categories:
            if expected in found_categories:
                print(f"   ✅ {expected} found")
            else:
                print(f"   ❌ {expected} missing")
    
    # Test 2: Menu items should have INR prices and be 33 items
    print("\n2. Testing Menu Items...")
    response = requests.get(f"{base_url}/menu")
    if response.status_code == 200:
        menu_items = response.json()
        print(f"   Found {len(menu_items)} menu items")
        
        if len(menu_items) >= 30:
            print("   ✅ Sufficient menu items (30+)")
        else:
            print(f"   ⚠️  Only {len(menu_items)} items, expected ~33")
        
        # Check a few items for price format
        sample_items = menu_items[:3]
        for item in sample_items:
            price = item.get('price', 0)
            print(f"   Item: {item['name']} - Price: {price} (should be INR)")
    
    # Test 3: Delivery zones should be Guntur/Krishna specific
    print("\n3. Testing Delivery Zones...")
    response = requests.get(f"{base_url}/delivery-zones")
    if response.status_code == 200:
        zones = response.json()
        print(f"   Found {len(zones)} delivery zones")
        expected_zones = ["Guntur City", "Vijayawada City", "Nearby Areas", "Outskirts"]
        
        for zone in zones:
            zone_name = zone['name']
            print(f"   Zone: {zone_name}")
            for expected in expected_zones:
                if expected in zone_name:
                    print(f"   ✅ {expected} zone found")
                    break
    
    # Test 4: Admin stats should show revenue in ₹
    print("\n4. Testing Admin Stats (Revenue Currency)...")
    session = requests.Session()
    
    # Login as admin
    admin_login = {"email": "admin@homekitchen.com", "password": "admin123"}
    login_response = session.post(f"{base_url}/auth/login", json=admin_login)
    
    if login_response.status_code == 200:
        print("   ✅ Admin login successful")
        
        # Get admin stats
        stats_response = session.get(f"{base_url}/admin/stats")
        if stats_response.status_code == 200:
            stats = stats_response.json()
            revenue = stats.get('total_revenue', 0)
            print(f"   Total Revenue: {revenue}")
            print("   Note: Backend returns numeric value, frontend should display with ₹ symbol")
        else:
            print(f"   ❌ Failed to get admin stats: {stats_response.status_code}")
    else:
        print(f"   ❌ Admin login failed: {login_response.status_code}")

if __name__ == "__main__":
    test_specific_features()