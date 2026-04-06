import requests
import sys
import json
from datetime import datetime

class CloudKitchenAPITester:
    def __init__(self, base_url="https://family-kitchen-hub-1.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_token = None
        self.customer_token = None
        self.test_order_id = None

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_type=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        # Add auth if needed
        if auth_type == "admin" and self.admin_token:
            headers['Authorization'] = f'Bearer {self.admin_token}'
        elif auth_type == "customer" and self.customer_token:
            headers['Authorization'] = f'Bearer {self.customer_token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json().get('detail', 'No detail')
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_public_endpoints(self):
        """Test public endpoints that don't require auth"""
        print("\n" + "="*50)
        print("TESTING PUBLIC ENDPOINTS")
        print("="*50)
        
        # Test categories
        success, data = self.run_test("Get Categories", "GET", "categories", 200)
        if success and len(data) >= 4:
            print(f"   Found {len(data)} categories")
            self.category_id = data[0]['id'] if data else None
        
        # Test menu items
        success, data = self.run_test("Get Menu Items", "GET", "menu", 200)
        if success and len(data) >= 10:
            print(f"   Found {len(data)} menu items")
            self.menu_item_id = data[0]['id'] if data else None
        
        # Test menu search
        self.run_test("Search Menu", "GET", "menu?search=dal", 200)
        
        # Test menu by category
        if hasattr(self, 'category_id') and self.category_id:
            self.run_test("Filter Menu by Category", "GET", f"menu?category_id={self.category_id}", 200)
        
        # Test delivery zones
        success, data = self.run_test("Get Delivery Zones", "GET", "delivery-zones", 200)
        if success and len(data) >= 3:
            print(f"   Found {len(data)} delivery zones")
            self.zone_id = data[0]['id'] if data else None

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("\n" + "="*50)
        print("TESTING AUTHENTICATION")
        print("="*50)
        
        # Test customer registration
        customer_data = {
            "name": "Test Customer",
            "email": "test@customer.com",
            "password": "test123",
            "phone": "+1234567890"
        }
        success, response = self.run_test("Customer Registration", "POST", "auth/register", 200, customer_data)
        if success:
            print(f"   Customer registered: {response.get('email')}")
        
        # Test customer login
        login_data = {"email": "test@customer.com", "password": "test123"}
        success, response = self.run_test("Customer Login", "POST", "auth/login", 200, login_data)
        if success:
            print(f"   Customer logged in: {response.get('email')}")
            # Check if cookies are set
            if 'access_token' in self.session.cookies:
                print("   ✅ Access token cookie set")
            else:
                print("   ⚠️  Access token cookie not found")
        
        # Test admin login
        admin_data = {"email": "admin@homekitchen.com", "password": "admin123"}
        success, response = self.run_test("Admin Login", "POST", "auth/login", 200, admin_data)
        if success and response.get('role') == 'admin':
            print(f"   Admin logged in: {response.get('email')}")
            if 'access_token' in self.session.cookies:
                print("   ✅ Admin access token cookie set")
        
        # Test get current user
        self.run_test("Get Current User", "GET", "auth/me", 200)
        
        # Test logout
        self.run_test("Logout", "POST", "auth/logout", 200)

    def test_order_endpoints(self):
        """Test order creation and management"""
        print("\n" + "="*50)
        print("TESTING ORDER ENDPOINTS")
        print("="*50)
        
        # Login as customer first
        login_data = {"email": "test@customer.com", "password": "test123"}
        success, _ = self.run_test("Customer Login for Orders", "POST", "auth/login", 200, login_data)
        
        if not success:
            print("❌ Cannot test orders - customer login failed")
            return
        
        # Create an order
        if hasattr(self, 'menu_item_id') and self.menu_item_id:
            order_data = {
                "items": [{"item_id": self.menu_item_id, "quantity": 2}],
                "delivery_address": "123 Test Street, Test City, TC 12345",
                "delivery_phone": "+1234567890",
                "delivery_zone_id": getattr(self, 'zone_id', None),
                "payment_method": "cod",
                "notes": "Test order"
            }
            success, response = self.run_test("Create Order", "POST", "orders", 200, order_data)
            if success:
                self.test_order_id = response.get('id')
                print(f"   Order created: {self.test_order_id}")
        
        # Get user orders
        self.run_test("Get User Orders", "GET", "orders", 200)

    def test_admin_endpoints(self):
        """Test admin-only endpoints"""
        print("\n" + "="*50)
        print("TESTING ADMIN ENDPOINTS")
        print("="*50)
        
        # Login as admin
        admin_data = {"email": "admin@homekitchen.com", "password": "admin123"}
        success, _ = self.run_test("Admin Login for Admin Tests", "POST", "auth/login", 200, admin_data)
        
        if not success:
            print("❌ Cannot test admin endpoints - admin login failed")
            return
        
        # Test admin stats
        success, stats = self.run_test("Get Admin Stats", "GET", "admin/stats", 200)
        if success:
            print(f"   Total orders: {stats.get('total_orders', 0)}")
            print(f"   Total customers: {stats.get('total_customers', 0)}")
            print(f"   Total revenue: ${stats.get('total_revenue', 0)}")
        
        # Test get all orders
        self.run_test("Get All Orders (Admin)", "GET", "orders/all", 200)
        
        # Test order status update if we have an order
        if self.test_order_id:
            status_data = {"order_status": "confirmed"}
            self.run_test("Update Order Status", "PUT", f"orders/{self.test_order_id}/status", 200, status_data)
        
        # Test menu management
        if hasattr(self, 'category_id'):
            new_item_data = {
                "name": "Test Item",
                "description": "A test menu item",
                "price": 9.99,
                "category_id": self.category_id,
                "is_available": True,
                "is_veg": True,
                "prep_time": 15
            }
            success, response = self.run_test("Create Menu Item", "POST", "menu", 200, new_item_data)
            if success:
                test_item_id = response.get('id')
                print(f"   Test item created: {test_item_id}")
                
                # Update the item
                update_data = {"price": 12.99}
                self.run_test("Update Menu Item", "PUT", f"menu/{test_item_id}", 200, update_data)
                
                # Delete the item
                self.run_test("Delete Menu Item", "DELETE", f"menu/{test_item_id}", 200)
        
        # Test delivery zone management
        zone_data = {
            "name": "Test Zone",
            "description": "Test delivery zone",
            "delivery_fee": 3.0,
            "min_order": 15.0,
            "is_active": True
        }
        success, response = self.run_test("Create Delivery Zone", "POST", "delivery-zones", 200, zone_data)
        if success:
            test_zone_id = response.get('id')
            print(f"   Test zone created: {test_zone_id}")
            
            # Update the zone
            update_data = {"delivery_fee": 4.0}
            self.run_test("Update Delivery Zone", "PUT", f"delivery-zones/{test_zone_id}", 200, update_data)
            
            # Delete the zone
            self.run_test("Delete Delivery Zone", "DELETE", f"delivery-zones/{test_zone_id}", 200)

    def test_error_cases(self):
        """Test error handling"""
        print("\n" + "="*50)
        print("TESTING ERROR CASES")
        print("="*50)
        
        # Test invalid login
        self.run_test("Invalid Login", "POST", "auth/login", 401, {"email": "invalid@test.com", "password": "wrong"})
        
        # Test unauthorized access to admin endpoint
        self.run_test("Unauthorized Admin Access", "GET", "admin/stats", 401)
        
        # Test invalid menu item
        self.run_test("Get Non-existent Menu Item", "GET", "menu/invalid-id", 404)
        
        # Test order without auth
        order_data = {
            "items": [{"item_id": "test", "quantity": 1}],
            "delivery_address": "Test",
            "delivery_phone": "123",
            "payment_method": "cod"
        }
        self.run_test("Create Order Without Auth", "POST", "orders", 401, order_data)

def main():
    print("🍽️  Cloud Kitchen API Testing Started")
    print("="*60)
    
    tester = CloudKitchenAPITester()
    
    # Run all test suites
    tester.test_public_endpoints()
    tester.test_auth_endpoints()
    tester.test_order_endpoints()
    tester.test_admin_endpoints()
    tester.test_error_cases()
    
    # Print final results
    print("\n" + "="*60)
    print("📊 FINAL RESULTS")
    print("="*60)
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed == tester.tests_run:
        print("\n🎉 All tests passed!")
        return 0
    else:
        print(f"\n⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())