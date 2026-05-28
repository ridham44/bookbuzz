# BookBuzz API Documentation - Student & User APIs

Complete guide for all Student and User-related API endpoints in BookBuzz application.

## Pinned Admin APIs

Use these endpoints for admin student-insight views, shipping management, and payment verification:

- `GET /api/admin/students/:studentId/orders`
- `GET /api/admin/students/:studentId/cart`
- `GET /api/admin/students/:studentId/selling-history`
- `GET /api/admin/students/:studentId/saved-books`
- `GET /api/admin-student-books/items?itemType=book|bundle|all`
- `PATCH /api/admin-student-books/items/:itemType/:id/review`
- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `PATCH /api/admin/orders/:id/exchange-status`
- `POST /api/admin/orders/:orderId/shipping/initiate` - Initiate shipping for order
- `PATCH /api/admin/orders/:orderId/shipping/status` - Update shipping status
- `GET /api/admin/orders/:orderId/shipping/track` - Get one order's shipping tracking details
- `GET /api/admin/orders/shipping/all` - Get all orders with shipping info
- `GET /api/admin/payment-methods` - Get all student payment methods
- `PATCH /api/admin/payment-methods/:paymentMethodId/verify-bank` - Verify bank details
- `PATCH /api/admin/payment-methods/:paymentMethodId/verify-upi` - Verify UPI

All of these endpoints require an admin token.

## Table of Contents
1. [Authentication](#authentication)
2. [Academic Structure APIs](#academic-structure-apis)
   - [University APIs](#university-apis)
   - [College APIs](#college-apis)
   - [Department APIs](#department-apis)
   - [Branch APIs](#branch-apis)
3. [Student Registration & Login APIs](#student-registration--login-apis)
4. [Student Profile APIs](#student-profile-apis)
5. [Shopping/Cart APIs](#shoppingcart-apis)
6. [Student Books (Sell/Trade) APIs](#student-books-selltrade-apis)
7. [Purchase APIs](#purchase-apis)
8. [Payment Methods APIs](#payment-methods-apis)
   - [Student Payment Methods APIs](#student-payment-methods-apis)
   - [Admin Payment Verification APIs](#admin-payment-verification-apis)
9. [Order Management & Shipping APIs](#order-management--shipping-apis)
   - [Student Order APIs](#student-order-apis)
  - [Razorpay Payment Integration](#razorpay-payment-integration)
   - [Shipping & Tracking APIs](#shipping--tracking-apis)
   - [Admin Shipping Management APIs](#admin-shipping-management-apis)
10. [Error Responses](#error-responses)

---

## Authentication

### Token-Based Authentication
Most endpoints require JWT authentication. Include the token in the request header:

```
Authorization: Bearer <your_jwt_token>
```

### User Roles
- `student` - Student user
- `user` - Regular user/buyer
- `admin` - Administrator

---

## Academic Structure APIs

These APIs provide access to the hierarchical academic structure of universities, colleges, departments, and branches. Students use these to select their academic details during registration.

### University APIs

#### 1. Get All Universities
**Endpoint:** `GET /api/universities`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch all universities with pagination and search support.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
search: <string> (optional, search by university name)
status: <string> (optional, values: Active, Inactive, Pending)
state: <string> (optional, filter by state)
country: <string> (optional, filter by country)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Universities fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Mumbai University",
      "country": "India",
      "state": "Maharashtra",
      "city": "Mumbai",
      "pincode": "400001",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "name": "Delhi University",
      "country": "India",
      "state": "Delhi",
      "city": "New Delhi",
      "pincode": "110007",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalRecords": 50
  }
}
```

  ### 5A. Get Order History (My Orders)
  **Endpoint:** `GET /api/users/trade-orders/my`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Description:** Fetch trade orders (buy/sell) placed by the logged-in student. Returns buy/sell items and order totals.

  **Success Response (200):**
  ```json
  {
    "success": true,
    "data": [
      {
        "_id": "64abc...",
        "tradeOrderId": "TRD-2026-0001",
        "buyItems": [
          {
            "bookId": "69d656cf5b0f13d66837e5e0",
            "book": {
              "_id": "69d656cf5b0f13d66837e5e0",
              "title": "CODING NINJA TETING",
              "author": "TESTING BOOK",
              "coverImage": "https://ik.imagekit.io/your_imagekit_id/books/punakha-dzong-1775654603540.jpg"
            },
            "quantity": 1,
            "unitPrice": 2400,
            "lineTotal": 2400
          }
        ],
        "sellItems": [],
        "buySubtotal": 2400,
        "sellCredit": 0,
        "payableAmount": 2440,
        "shippingCharge": 40,
        "status": "Completed",
        "createdAt": "2026-05-08T12:00:00Z"
      }
    ]
  }
  ```

  ---

  ### 5B. Get Order By ID
  **Endpoint:** `GET /api/users/trade-orders/:id`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Description:** Fetch a single trade order by its MongoDB `_id`. Use this when opening one order from order history.

  **URL Parameters:**
  ```
  id: <trade_order_id> (MongoDB ObjectId)
  ```

  **Success Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "_id": "64abc...",
      "tradeOrderId": "TRD-2026-0001",
      "studentId": "69fdd...",
      "addressId": {
        "_id": "507f1f77bcf86cd799439099",
        "label": "Home",
        "fullName": "John Doe",
        "phone": "9876543210",
        "addressLine1": "123, Main Street",
        "addressLine2": "Near Central Park",
        "city": "Mumbai",
        "state": "Maharashtra",
        "country": "India",
        "pincode": "400001",
        "isDefault": true
      },
      "shippingAddress": {
        "fullName": "John Doe",
        "phone": "9876543210",
        "addressLine1": "123, Main Street",
        "addressLine2": "Near Central Park",
        "city": "Mumbai",
        "state": "Maharashtra",
        "country": "India",
        "pincode": "400001"
      },
      "buyItems": [
        {
          "bookId": "69d656cf5b0f13d66837e5e0",
          "title": "CODING NINJA TETING",
          "quantity": 1,
          "unitPrice": 2400,
          "lineTotal": 2400,
          "itemType": "buy"
        }
      ],
      "sellItems": [],
      "buySubtotal": 2400,
      "sellCredit": 0,
      "shippingCharge": 40,
      "payableAmount": 2440,
      "status": "Completed",
      "createdAt": "2026-05-08T12:00:00Z",
      "updatedAt": "2026-05-08T12:05:00Z"
    }
  }
  ```

  ### 5C. Reorder Order Books
  **Endpoint:** `POST /api/users/trade-orders/:id/reorder`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Description:** Add only the buy-side books from a previous order back into the cart with their quantities. Exchange items from the order are ignored.

  **URL Parameters:**
  ```
  id: <trade_order_id> (MongoDB ObjectId)
  ```

  **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Order books added to cart successfully"
  }
  ```

  ---

  ### Saved Books (Wishlist)

  #### 1. Save a Book
  **Endpoint:** `POST /api/users/saved-books`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Request Body:**
  ```json
  {
    "bookId": "507f1f77bcf86cd799439011"
  }
  ```

  **Success Response (201):**
  ```json
  {
    "success": true,
    "message": "Book saved",
    "data": {
      "_id": "64def...",
      "studentId": "69fdd...",
      "bookId": "507f1f77bcf86cd799439011",
      "createdAt": "2026-05-08T12:00:00Z"
    }
  }
  ```

  #### 2. Get Saved Books
  **Endpoint:** `GET /api/users/saved-books`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Success Response (200):**
  ```json
  {
    "success": true,
    "data": [
      {
        "_id": "64def...",
        "bookId": "507f1f77bcf86cd799439011",
        "title": "Advanced Mathematics",
        "author": "John Smith",
        "sellingPrice": 399,
        "coverImage": "https://ik.imagekit.io/your_imagekit_id/books/advanced-math-1715151515.jpg",
        "savedAt": "2026-05-08T12:00:00Z"
      }
    ]
  }
  ```

  #### 3. Remove Saved Book
  **Endpoint:** `DELETE /api/users/saved-books/:bookId`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Saved book removed"
  }
  ```


---

#### 2. Get University By ID
**Endpoint:** `GET /api/universities/:id`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch details of a specific university.

**URL Parameters:**
```
id: <university_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "University fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Mumbai University",
    "country": "India",
    "state": "Maharashtra",
    "city": "Mumbai",
    "pincode": "400001",
    "status": "Active",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

  ---

  ### 5D. Razorpay Payment Integration
  **Environment Variables:**
  ```
  RAZORPAY_KEY_ID=your_razorpay_key_id
  RAZORPAY_KEY_SECRET=your_razorpay_key_secret
  ```

  **Description:** Use this flow to collect online payment for a completed cart checkout without changing the existing checkout API.

  **Frontend Flow:**
  1. Call `POST /api/users/cart/checkout` to create the trade order.
  2. Read `tradeOrderId` and `payableAmount` from the checkout response.
  3. Call `POST /api/users/trade-orders/:tradeOrderId/payment/razorpay/order` to create the Razorpay order.
  4. Open Razorpay Checkout on the frontend with the returned `keyId`, `razorpayOrderId`, `amountInPaise`, and `currency`.
  5. After payment success, call `POST /api/users/trade-orders/:tradeOrderId/payment/razorpay/verify` with `razorpayOrderId`, `razorpayPaymentId`, and `razorpaySignature`.
  6. Use `GET /api/users/trade-orders/:id` or `GET /api/users/trade-orders/my` to show the updated payment status.

  **Create Razorpay Order**
  **Endpoint:** `POST /api/users/trade-orders/:tradeOrderId/payment/razorpay/order`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **URL Parameters:**
  ```
  tradeOrderId: <trade_order_id> (BookBuzz tradeOrderId, for example TRD-2026-0001)
  ```

  **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Razorpay order created successfully",
    "data": {
      "keyId": "rzp_test_xxxxx",
      "tradeOrderId": "TRD-2026-0001",
      "tradeOrderMongoId": "64abc...",
      "razorpayOrderId": "order_QWERTY123",
      "amount": 2440,
      "amountInPaise": 244000,
      "currency": "INR",
      "receipt": "TRD-2026-0001"
    }
  }
  ```

  **Verify Razorpay Payment**
  **Endpoint:** `POST /api/users/trade-orders/:tradeOrderId/payment/razorpay/verify`

  **Authentication:** Required (JWT Token)
  **Role:** student, user

  **Request Body:**
  ```json
  {
    "razorpayOrderId": "order_QWERTY123",
    "razorpayPaymentId": "pay_QWERTY123",
    "razorpaySignature": "generated_signature"
  }
  ```

  **Success Response (200):**
  ```json
  {
    "success": true,
    "message": "Payment verified successfully",
    "data": {
      "tradeOrderId": "TRD-2026-0001",
      "paymentStatus": "paid",
      "paymentMethod": "razorpay",
      "razorpayOrderId": "order_QWERTY123",
      "razorpayPaymentId": "pay_QWERTY123",
      "paymentCapturedAt": "2026-05-19T12:00:00.000Z",
      "payableAmount": 2440
    }
  }
  ```

  **Frontend Notes:**
  - Use `amountInPaise` directly in Razorpay Checkout.
  - Keep `keyId` on the client side, but never expose `RAZORPAY_KEY_SECRET`.
  - Save `tradeOrderId` locally until verification is complete.
  - If the user closes the Razorpay modal, you can call the create-order endpoint again and reuse the same checkout flow.

---

### College APIs

#### 1. Get All Colleges
**Endpoint:** `GET /api/colleges`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch all colleges with pagination, search, and filtering support.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
search: <string> (optional, search by college name)
universityId: <string> (optional, filter by university)
status: <string> (optional, values: Active, Inactive)
state: <string> (optional, filter by state)
city: <string> (optional, filter by city)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Colleges fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439021",
      "name": "IIT Mumbai",
      "universityId": "507f1f77bcf86cd799439011",
      "country": "India",
      "state": "Maharashtra",
      "city": "Mumbai",
      "pincode": "400076",
      "address": "IIT Bombay, Powai, Mumbai",
      "contactName": "Dr. John Smith",
      "email": "info@iitb.ac.in",
      "phone": "9876543210",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439022",
      "name": "NIT Mumbai",
      "universityId": "507f1f77bcf86cd799439011",
      "country": "India",
      "state": "Maharashtra",
      "city": "Mumbai",
      "pincode": "400078",
      "address": "NIT Bombay Campus",
      "contactName": "Dr. Jane Doe",
      "email": "info@nitb.ac.in",
      "phone": "9876543211",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalRecords": 100
  }
}
```

---

#### 2. Get College By ID
**Endpoint:** `GET /api/colleges/:id`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch details of a specific college.

**URL Parameters:**
```
id: <college_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "College fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439021",
    "name": "IIT Mumbai",
    "universityId": "507f1f77bcf86cd799439011",
    "country": "India",
    "state": "Maharashtra",
    "city": "Mumbai",
    "pincode": "400076",
    "address": "IIT Bombay, Powai, Mumbai",
    "contactName": "Dr. John Smith",
    "email": "info@iitb.ac.in",
    "phone": "9876543210",
    "status": "Active",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

### Department APIs

#### 1. Get All Departments
**Endpoint:** `GET /api/departments`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch all departments with pagination, search, and filtering support.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
search: <string> (optional, search by department name)
collegeId: <string> (optional, filter by college)
status: <string> (optional, values: Active, Inactive)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Departments fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439031",
      "name": "Computer Science",
      "collegeId": "507f1f77bcf86cd799439021",
      "collegeName": "IIT Mumbai",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439032",
      "name": "Electronics Engineering",
      "collegeId": "507f1f77bcf86cd799439021",
      "collegeName": "IIT Mumbai",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439033",
      "name": "Mechanical Engineering",
      "collegeId": "507f1f77bcf86cd799439021",
      "collegeName": "IIT Mumbai",
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalRecords": 45
  }
}
```

---

#### 2. Get Department By ID
**Endpoint:** `GET /api/departments/:id`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch details of a specific department.

**URL Parameters:**
```
id: <department_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Department fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439031",
    "name": "Computer Science",
    "collegeId": "507f1f77bcf86cd799439021",
    "collegeName": "IIT Mumbai",
    "status": "Active",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

### Branch APIs

#### 1. Get All Branches
**Endpoint:** `GET /api/branches`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch all branches with pagination, search, and filtering support. Branches represent different specializations/streams within a department.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
search: <string> (optional, search by branch name)
departmentId: <string> (optional, filter by department)
status: <string> (optional, values: Active, Inactive)
duration: <number> (optional, filter by course duration in years)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Branches fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439041",
      "name": "Computer Science (UG)",
      "departmentId": "507f1f77bcf86cd799439031",
      "departmentName": "Computer Science",
      "duration": 4,
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439042",
      "name": "Computer Science (Advanced)",
      "departmentId": "507f1f77bcf86cd799439031",
      "departmentName": "Computer Science",
      "duration": 2,
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439043",
      "name": "Electronics Engineering",
      "departmentId": "507f1f77bcf86cd799439032",
      "departmentName": "Electronics Engineering",
      "duration": 4,
      "status": "Active",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalRecords": 28
  }
}
```

---

#### 2. Get Branch By ID
**Endpoint:** `GET /api/branches/:id`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch details of a specific branch.

**URL Parameters:**
```
id: <branch_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Branch fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439041",
    "name": "Computer Science (UG)",
    "departmentId": "507f1f77bcf86cd799439031",
    "departmentName": "Computer Science",
    "duration": 4,
    "status": "Active",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

## Student Registration & Login APIs

### 1. Send Registration OTP
**Endpoint:** `POST /api/students/send-register-otp`

**Description:** Initiate student registration with OTP verification. Upload profile image (optional).

**Headers:**
```
Content-Type: multipart/form-data
```

**Request Body:**
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "dateOfBirth": "2002-01-15",
  "gender": "Male",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "pincode": "400001",
  "permanentAddress": "123, Main Street, Mumbai",
  "profileImage": <file>
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "data": {
    "phone": "9876543210",
    "otp": "123456"
  }
}
```

**Validation Rules:**
- `fullName` - Required, string
- `email` - Required, valid email format
- `phone` - Required, 10-digit number
- `dateOfBirth` - Required, valid date
- `gender` - Required, must be one of: "Male", "Female", "Other"
- `city` - Required, string
- `state` - Required, string
- `country` - Optional, defaults to "India"
- `pincode` - Required, string
- `permanentAddress` - Required, string
- `profileImage` - Optional, image file

---

### 2. Resend Registration OTP
**Endpoint:** `POST /api/students/resend-register-otp`

**Description:** Resend OTP if not received initially.

**Request Body:**
```json
{
  "phone": "9876543210"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "OTP resent successfully",
  "data": {
    "phone": "9876543210",
    "otp": "123456"
  }
}
```

---

### 3. Verify Registration OTP
**Endpoint:** `POST /api/students/verify-register-otp`

**Description:** Verify OTP to complete student registration. Student account is created after successful verification.

**Request Body:**
```json
{
  "phone": "9876543210",
  "otp": "123456"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Student registered successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "dateOfBirth": "2002-01-15",
    "gender": "Male",
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India",
    "pincode": "400001",
    "permanentAddress": "123, Main Street, Mumbai",
    "profileImage": "profile_image_url",
    "role": "student",
    "isPhoneVerified": true,
    "academicDetailsCompleted": false,
    "status": "Active"
  }
}
```

---

### 4. Send Login OTP
**Endpoint:** `POST /api/students/send-login-otp`

**Description:** Send OTP to student's phone for login.

**Request Body:**
```json
{
  "phone": "9876543210"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "data": {
    "phone": "9876543210",
    "otp": "123456"
  }
}
```

---

### 5. Resend Login OTP
**Endpoint:** `POST /api/students/resend-login-otp`

**Description:** Resend login OTP if not received.

**Request Body:**
```json
{
  "phone": "9876543210"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "OTP resent successfully",
  "data": {
    "phone": "9876543210",
    "otp": "123456"
  }
}
```

---

### 6. Verify Login OTP
**Endpoint:** `POST /api/students/verify-login-otp`

**Description:** Verify login OTP and get JWT token for authentication.

**Request Body:**
```json
{
  "phone": "9876543210",
  "otp": "123456"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "student": {
      "_id": "507f1f77bcf86cd799439011",
      "fullName": "John Doe",
      "email": "john@example.com",
      "phone": "9876543210",
      "role": "student"
    }
  }
}
```

---

## Student Profile APIs

### 1. Add/Update Academic Details
**Endpoint:** `PUT /api/students/academic-details`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Complete or update student's academic details.

**Request Body:**
```json
{
  "universityId": "507f1f77bcf86cd799439011",
  "collegeId": "507f1f77bcf86cd799439012",
  "departmentId": "507f1f77bcf86cd799439013",
  "branchId": "507f1f77bcf86cd799439014",
  "enrollmentDate": "2020-07-20",
  "currentSemester": 5,
  "completedCredits": 60,
  "totalCredits": 120
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Academic details added successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "fullName": "John Doe",
    "email": "john@example.com",
    "academicDetailsCompleted": true,
    "universityId": "507f1f77bcf86cd799439011",
    "collegeId": "507f1f77bcf86cd799439012",
    "departmentId": "507f1f77bcf86cd799439013",
    "branchId": "507f1f77bcf86cd799439014",
    "enrollmentDate": "2020-07-20",
    "currentSemester": 5,
    "completedCredits": 60,
    "totalCredits": 120
  }
}
```

**Validation Rules:**
- `universityId` - Required, valid MongoDB ObjectId
- `collegeId` - Required, valid MongoDB ObjectId
- `departmentId` - Required, valid MongoDB ObjectId
- `branchId` - Required, valid MongoDB ObjectId
- `enrollmentDate` - Required, valid date
- `currentSemester` - Required, number
- `completedCredits` - Optional, number
- `totalCredits` - Optional, number

---

### 2. Get Student By ID
**Endpoint:** `GET /api/students/:id`

**Authentication:** Required (JWT Token)
**Role:** admin, user, student

**Description:** Fetch student details by student ID.

**URL Parameters:**
```
id: <student_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "personalInformation": {
      "fullLegalName": "John Doe",
      "emailAddress": "john@example.com",
      "phoneNumber": "9876543210",
      "dateOfBirth": "2002-01-15",
      "gender": "Male",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "pincode": "400001",
      "permanentAddress": "123, Main Street, Mumbai",
      "profileImage": "profile_image_url"
    },
    "academicProfile": {
      "universityId": "507f1f77bcf86cd799439011",
      "university": "Mumbai University",
      "affiliatedCollege": "IIT Mumbai",
      "collegeId": "507f1f77bcf86cd799439021",
      "department": "Computer Science",
      "departmentId": "507f1f77bcf86cd799439031",
      "branch": "Computer Science (UG)",
      "branchId": "507f1f77bcf86cd799439041",
      "courseMajor": "Software Engineering",
      "facultyAdvisor": "Dr. John Smith",
      "enrollmentDate": "2020-07-20",
      "currentSemester": 5,
      "completedCredits": 60,
      "totalCredits": 120,
      "collegeCode": "IITB",
      "branchCode": "CSE-UG",
      "creditSummary": "60 / 120",
      "status": "Active"
    }
  }
}
```

---

### 3. Get All Students
**Endpoint:** `GET /api/students`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch all students with pagination support.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
search: <string> (optional, search by name or email)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Students fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "fullName": "John Doe",
      "email": "john@example.com",
      "phone": "9876543210",
      "role": "student",
      "status": "Active",
      "orderCount": 3
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "fullName": "Jane Smith",
      "email": "jane@example.com",
      "phone": "9876543211",
      "role": "student",
      "status": "Active",
      "orderCount": 0
    }
  ],/*
 * ESP32 ECG v8.1 — Flutter Controlled WiFi Config (Stable Version)
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <esp_system.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>

// -------------------- CONFIG --------------------
#define API_URL "https://api-for-ecg.onrender.com/api/ecg"
#define WIFI_CFG_DEVICE_URL "https://api-for-ecg.onrender.com/api/wifi-config/device/"
#define DEFAULT_DEVICE_ID "ESP_ECG_123"
#define DEFAULT_USER_ID ""
#define MAX_DEVICE_ID_LEN 32

#define ECG_PIN 36
#define LO_PLUS_PIN 18
#define LO_MINUS_PIN 5
#define LED_PIN 2

#define SAMPLE_RATE 360
#define SAMPLE_INTERVAL_US 2778
#define WINDOW_SIZE 360
#define ANALYSIS_WINDOW_SIZE 1800
#define QUEUE_DEPTH 10

// -------------------- GLOBALS --------------------
WebServer server(80);
Preferences prefs;

char deviceId[MAX_DEVICE_ID_LEN] = DEFAULT_DEVICE_ID;
char userId[MAX_DEVICE_ID_LEN] = DEFAULT_USER_ID;

WiFiClientSecure client;
HTTPClient http;

struct Block {
  uint16_t data[WINDOW_SIZE];
  uint32_t seq;
  bool lo;
  char userId[MAX_DEVICE_ID_LEN];
  char deviceId[MAX_DEVICE_ID_LEN];
};

uint16_t buffers[2][WINDOW_SIZE];
uint16_t analysisWindow[ANALYSIS_WINDOW_SIZE];
uint16_t analysisSnapshot[ANALYSIS_WINDOW_SIZE];
volatile int activeBuffer = 0;
volatile int sampleIndex = 0;
volatile bool blockReady = false;
volatile bool leadsOff = false;
volatile uint32_t blockSeq = 0;
volatile uint32_t analysisWriteIndex = 0;
volatile uint32_t analysisSampleCount = 0;
volatile uint32_t analysisLatestSeq = 0;

QueueHandle_t blockQueue = NULL;
uint32_t queueOverflows = 0;

unsigned long lastUserSyncMs = 0;
const unsigned long USER_SYNC_INTERVAL_MS = 15000;

String reconnectSsid = "";
String reconnectPass = "";
bool hasReconnectCreds = false;
unsigned long lastReconnectAttemptMs = 0;
const unsigned long RECONNECT_INTERVAL_MS = 5000;

// Timer
hw_timer_t *timer = NULL;
portMUX_TYPE timerMux = portMUX_INITIALIZER_UNLOCKED;
portMUX_TYPE analysisMux = portMUX_INITIALIZER_UNLOCKED;

// ============================================================
// TIMER ISR (Perfect 360Hz)
// ============================================================
void IRAM_ATTR onTimer() {
  portENTER_CRITICAL_ISR(&timerMux);

  leadsOff = (digitalRead(LO_PLUS_PIN) == HIGH ||
              digitalRead(LO_MINUS_PIN) == HIGH);

  buffers[activeBuffer][sampleIndex] =
      leadsOff ? 0 : (uint16_t)analogRead(ECG_PIN);
  sampleIndex++;

  if (sampleIndex >= WINDOW_SIZE) {
    sampleIndex = 0;
    activeBuffer = 1 - activeBuffer;
    blockSeq++;
    blockReady = true;
  }

  portEXIT_CRITICAL_ISR(&timerMux);
}

// ============================================================
// DEVICE ID
// ============================================================
void loadDeviceId() {
  prefs.begin("ecg_cfg", true);
  String id = prefs.getString("device_id", DEFAULT_DEVICE_ID);
  String uid = prefs.getString("user_id", "");
  prefs.end();

  id.toCharArray(deviceId, MAX_DEVICE_ID_LEN);
  uid.toCharArray(userId, MAX_DEVICE_ID_LEN);

  // Keep backward compatibility: if userId not set, mirror deviceId.
  if (strlen(userId) == 0) {
    strncpy(userId, deviceId, MAX_DEVICE_ID_LEN - 1);
    userId[MAX_DEVICE_ID_LEN - 1] = '\0';
  }
}

void saveDeviceId(const char* id) {
  prefs.begin("ecg_cfg", false);
  prefs.putString("device_id", id);
  prefs.end();
}

void saveUserId(const char* id) {
  prefs.begin("ecg_cfg", false);
  prefs.putString("user_id", id);
  prefs.end();
}

void saveWifiCredentials(const char* ssid, const char* password) {
  prefs.begin("ecg_cfg", false);
  prefs.putString("wifi_ssid", ssid);
  prefs.putString("wifi_pass", password);
  prefs.end();
}

void clearWifiCredentials() {
  prefs.begin("ecg_cfg", false);
  prefs.remove("wifi_ssid");
  prefs.remove("wifi_pass");
  prefs.end();

  reconnectSsid = "";
  reconnectPass = "";
  hasReconnectCreds = false;

  Serial.println("[WiFi] Saved credentials cleared");
}

const char* resetReasonToString(esp_reset_reason_t reason) {
  switch (reason) {
    case ESP_RST_UNKNOWN: return "UNKNOWN";
    case ESP_RST_POWERON: return "POWERON";
    case ESP_RST_EXT: return "EXT";
    case ESP_RST_SW: return "SW";
    case ESP_RST_PANIC: return "PANIC";
    case ESP_RST_INT_WDT: return "INT_WDT";
    case ESP_RST_TASK_WDT: return "TASK_WDT";
    case ESP_RST_WDT: return "WDT";
    case ESP_RST_DEEPSLEEP: return "DEEPSLEEP";
    case ESP_RST_BROWNOUT: return "BROWNOUT";
    case ESP_RST_SDIO: return "SDIO";
    default: return "OTHER";
  }
}

bool loadWifiCredentials(String& ssid, String& password) {
  prefs.begin("ecg_cfg", true);
  ssid = prefs.getString("wifi_ssid", "");
  password = prefs.getString("wifi_pass", "");
  prefs.end();
  return ssid.length() > 0 && password.length() > 0;
}

bool connectSavedWiFi() {
  String ssid;
  String password;

  if (!loadWifiCredentials(ssid, password)) {
    Serial.println("[WiFi] No saved credentials found");
    return false;
  }

  Serial.println("[WiFi] Connecting to saved network: " + ssid);

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), password.c_str());

  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 20) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected!");
    Serial.println(WiFi.localIP());
    digitalWrite(LED_PIN, HIGH);
    reconnectSsid = ssid;
    reconnectPass = password;
    hasReconnectCreds = true;
    return true;
  }

  Serial.println("\n[WiFi] Saved network failed, will use AP mode");
  return false;
}

void attemptReconnectIfNeeded() {
  if (WiFi.status() == WL_CONNECTED) return;

  unsigned long now = millis();
  if ((now - lastReconnectAttemptMs) < RECONNECT_INTERVAL_MS) return;
  lastReconnectAttemptMs = now;

  if (!hasReconnectCreds) {
    String ssid;
    String password;
    if (loadWifiCredentials(ssid, password)) {
      reconnectSsid = ssid;
      reconnectPass = password;
      hasReconnectCreds = true;
    }
  }

  if (!hasReconnectCreds) return;

  Serial.println("[WiFi] Reconnecting...");
  WiFi.mode(WIFI_STA);
  WiFi.disconnect(false, false);
  delay(50);
  WiFi.begin(reconnectSsid.c_str(), reconnectPass.c_str());
}

// ============================================================
// START AP MODE
// ============================================================
void startAP() {
  WiFi.mode(WIFI_AP);
  WiFi.softAP("ECG_Setup", "12345678");

  Serial.println("AP Started");
  Serial.println(WiFi.softAPIP());
}

// ============================================================
// WIFI CONFIG API
// ============================================================
void handleWifiConfig() {
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
    return;
  }

  String body = server.arg("plain");
  Serial.println("Received: " + body);

  DynamicJsonDocument doc(512);
  deserializeJson(doc, body);

  String ssid = doc["ssid"];
  String password = doc["password"];
  String newDeviceId = doc["deviceId"];
  String newUserId = doc["userId"];
  bool hasSsid = ssid.length() > 0;
  bool hasPassword = password.length() > 0;
  bool hasWifiCreds = hasSsid && hasPassword;

  if (newDeviceId.length() > 0) {
    strncpy(deviceId, newDeviceId.c_str(), MAX_DEVICE_ID_LEN - 1);
    deviceId[MAX_DEVICE_ID_LEN - 1] = '\0';
    saveDeviceId(deviceId);
  }

  if (newUserId.length() > 0) {
    strncpy(userId, newUserId.c_str(), MAX_DEVICE_ID_LEN - 1);
    userId[MAX_DEVICE_ID_LEN - 1] = '\0';
    saveUserId(userId);
  } else {
    // Do NOT overwrite existing userId on ID-only/device-only requests.
    // Only fallback to deviceId if userId is actually empty.
    if (strlen(userId) == 0) {
      strncpy(userId, deviceId, MAX_DEVICE_ID_LEN - 1);
      userId[MAX_DEVICE_ID_LEN - 1] = '\0';
      saveUserId(userId);
    }
  }

  // ID-only update path: do not touch WiFi connection state.
  // WiFi setup is allowed only when BOTH ssid and password are provided.
  if (!hasWifiCreds) {
    if (hasSsid != hasPassword) {
      Serial.println("[CFG] Partial WiFi credentials received; ignoring WiFi change");
    }

    String resp = "{";
    resp += "\"status\":\"ids_updated\",";
    resp += "\"deviceId\":\"" + String(deviceId) + "\",";
    resp += "\"userId\":\"" + String(userId) + "\",";
    resp += "\"connected\":" + String(WiFi.status() == WL_CONNECTED ? "true" : "false");
    resp += "}";

    server.send(200, "application/json", resp);
    Serial.println("[CFG] IDs updated without WiFi reconnect");
    return;
  }

  // Respond FIRST
  server.send(200, "application/json", "{\"status\":\"connecting\"}");

  delay(2000); // 🔥 Important (allow Flutter to finish)

  // Switch to STA
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), password.c_str());

  Serial.println("Connecting to WiFi...");

  // Wait connection
  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 20) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nConnected!");
    Serial.println(WiFi.localIP());
    digitalWrite(LED_PIN, HIGH);
    saveWifiCredentials(ssid.c_str(), password.c_str());
    reconnectSsid = ssid;
    reconnectPass = password;
    hasReconnectCreds = true;
  } else {
    Serial.println("\nFailed! Restarting AP...");
    startAP(); // fallback
    return;
  }

  // Stop AP AFTER connection
  WiFi.softAPdisconnect(true);
}

// ============================================================
// SERVER
// ============================================================
void startServer() {
  server.on("/wifi-config", HTTP_POST, handleWifiConfig);

  server.on("/status", HTTP_GET, []() {
    bool connected = WiFi.status() == WL_CONNECTED;
    server.send(200, "application/json",
      String("{\"connected\":") + (connected ? "true" : "false") + "}");
  });

  server.begin();
}

String buildPayload(const Block& blk) {
  String json = "{";
  json += "\"userId\":\"" + String(blk.userId) + "\",";
  json += "\"deviceId\":\"" + String(blk.deviceId) + "\",";
  json += "\"seq\":" + String(blk.seq) + ",";
  json += "\"sr\":" + String(SAMPLE_RATE) + ",";
  json += "\"lo\":" + String(blk.lo ? "true" : "false") + ",";
  json += "\"data\":[";

  for (int i = 0; i < WINDOW_SIZE; i++) {
    json += String(blk.data[i]);
    if (i < WINDOW_SIZE - 1) json += ",";
  }

  json += "]}";
  return json;
}

void appendAnalysisBlock(const Block& blk) {
  portENTER_CRITICAL(&analysisMux);
  for (int i = 0; i < WINDOW_SIZE; i++) {
    analysisWindow[analysisWriteIndex] = blk.data[i];
    analysisWriteIndex = (analysisWriteIndex + 1) % ANALYSIS_WINDOW_SIZE;
    if (analysisSampleCount < ANALYSIS_WINDOW_SIZE) {
      analysisSampleCount++;
    }
  }
  analysisLatestSeq = blk.seq;
  portEXIT_CRITICAL(&analysisMux);
}

bool copyAnalysisWindow(uint16_t* outSamples, uint32_t& sampleCount, uint32_t& latestSeq) {
  portENTER_CRITICAL(&analysisMux);
  sampleCount = analysisSampleCount;
  latestSeq = analysisLatestSeq;
  if (sampleCount < ANALYSIS_WINDOW_SIZE) {
    portEXIT_CRITICAL(&analysisMux);
    return false;
  }

  uint32_t start = analysisWriteIndex;
  for (int i = 0; i < ANALYSIS_WINDOW_SIZE; i++) {
    outSamples[i] = analysisWindow[(start + i) % ANALYSIS_WINDOW_SIZE];
  }
  portEXIT_CRITICAL(&analysisMux);
  return true;
}

String validationConditionName(const String& reason) {
  if (reason.startsWith("LEADS_OFF")) return "Poor signal quality";
  if (reason.startsWith("TOO_MANY_ZERO_SAMPLES")) return "Poor signal quality";
  if (reason.startsWith("CLIPPED_SIGNAL")) return "Poor signal quality";
  if (reason.startsWith("LOW_AMPLITUDE")) return "Poor signal quality";
  if (reason.startsWith("NOISY_SIGNAL")) return "Poor signal quality";
  return "Poor signal quality";
}

String validationDetailText(const String& reason) {
  if (reason.startsWith("LEADS_OFF")) return "Check electrode placement or connection";
  if (reason.startsWith("TOO_MANY_ZERO_SAMPLES=")) {
    String ratio = reason.substring(String("TOO_MANY_ZERO_SAMPLES=").length());
    return "zero ratio=" + ratio + " (threshold 15%)";
  }
  if (reason.startsWith("CLIPPED_SIGNAL=")) {
    String ratio = reason.substring(String("CLIPPED_SIGNAL=").length());
    return "clipping ratio=" + ratio + " (threshold 2%)";
  }
  if (reason.startsWith("LOW_AMPLITUDE=")) {
    String ptp = reason.substring(String("LOW_AMPLITUDE=").length());
    return "ptp=" + ptp + " (threshold 80)";
  }
  if (reason.startsWith("NOISY_SIGNAL=")) {
    String ratio = reason.substring(String("NOISY_SIGNAL=").length());
    return "noise ratio=" + ratio + " (threshold 12.5%)";
  }
  return "Check electrodes";
}

bool validateBlock(const Block& blk, String& reason) {
  reason = "";

  if (blk.lo) {
    reason = "LEADS_OFF";
    return true;
  }

  uint16_t minV = UINT16_MAX;
  uint16_t maxV = 0;
  uint32_t zeroCount = 0;
  uint32_t clipCount = 0;
  uint32_t spikeCount = 0;

  for (int i = 0; i < WINDOW_SIZE; i++) {
    uint16_t value = blk.data[i];
    if (value == 0) zeroCount++;
    if (value <= 110 || value >= 3890) clipCount++;
    if (value < minV) minV = value;
    if (value > maxV) maxV = value;

    if (i > 0) {
      int delta = abs((int)value - (int)blk.data[i - 1]);
      if (delta > 800) spikeCount++;
    }
  }

  float zeroRatio = (float)zeroCount / (float)WINDOW_SIZE;
  float clipRatio = (float)clipCount / (float)WINDOW_SIZE;
  uint16_t ptp = maxV - minV;

  if (zeroRatio > 0.15f) {
    reason = "TOO_MANY_ZERO_SAMPLES=" + String(zeroRatio, 2);
  } else if (clipRatio > 0.02f) {
    reason = "CLIPPED_SIGNAL=" + String(clipRatio, 2);
  } else if (ptp < 80) {
    reason = "LOW_AMPLITUDE=" + String(ptp);
  } else if (spikeCount > (WINDOW_SIZE / 8)) {
    float spikeRatio = (float)spikeCount / (float)WINDOW_SIZE;
    reason = "NOISY_SIGNAL=" + String(spikeRatio, 2);
  }

  return reason.length() > 0;
}

void estimateBpmFromWindow(const uint16_t* samples, int sampleCount, float& bpm, float& cv, int& peakCount, float& maxGapMs, float& minGapMs, String& detail) {
  long sum = 0;
  for (int i = 0; i < sampleCount; i++) {
    sum += samples[i];
  }

  float mean = (float)sum / (float)sampleCount;
  float centered[ANALYSIS_WINDOW_SIZE];
  float maxAbs = 0.0f;

  for (int i = 0; i < sampleCount; i++) {
    centered[i] = (float)samples[i] - mean;
    float absVal = fabs(centered[i]);
    if (absVal > maxAbs) maxAbs = absVal;
  }

  if (maxAbs < 30.0f) {
    detail = "signal too flat for bpm estimate";
    bpm = 0.0f;
    cv = 0.0f;
    peakCount = 0;
    maxGapMs = 0.0f;
    minGapMs = 0.0f;
    return;
  }

  float threshold = maxAbs * 0.45f;
  int peaks[8];
  peakCount = 0;
  int minDistance = SAMPLE_RATE / 4;
  int lastPeak = -minDistance;

  for (int i = 1; i < sampleCount - 1; i++) {
    if (centered[i] < threshold) continue;
    if (centered[i] <= centered[i - 1] || centered[i] < centered[i + 1]) continue;
    if ((i - lastPeak) < minDistance) continue;

    if (peakCount < 8) {
      peaks[peakCount++] = i;
      lastPeak = i;
    }
  }

  if (peakCount < 2) {
    detail = "insufficient peaks for bpm estimate";
    bpm = 0.0f;
    cv = 0.0f;
    maxGapMs = 0.0f;
    minGapMs = 0.0f;
    return;
  }

  float rrSum = 0.0f;
  float rrSqSum = 0.0f;
  maxGapMs = 0.0f;
  minGapMs = 3000.0f;
  for (int i = 1; i < peakCount; i++) {
    float gapSamples = (float)(peaks[i] - peaks[i - 1]);
    float gapMs = (gapSamples / (float)SAMPLE_RATE) * 1000.0f;
    rrSum += gapSamples;
    rrSqSum += gapSamples * gapSamples;
    if (gapMs > maxGapMs) maxGapMs = gapMs;
    if (gapMs < minGapMs) minGapMs = gapMs;
  }

  float meanSamples = rrSum / (float)(peakCount - 1);
  if (meanSamples <= 0.0f) {
    detail = "invalid rr interval";
    bpm = 0.0f;
    cv = 0.0f;
    return;
  }

  float rrVariance = (rrSqSum / (float)(peakCount - 1)) - (meanSamples * meanSamples);
  if (rrVariance < 0.0f) rrVariance = 0.0f;
  cv = sqrt(rrVariance) / (meanSamples + 1e-9f);
  bpm = 60.0f * (float)SAMPLE_RATE / meanSamples;
  detail = "peaks=" + String(peakCount) + ", bpm=" + String(bpm, 1) + ", cv=" + String(cv, 3);
}

void analyzeSamples(const uint16_t* samples, int sampleCount, String& condition, String& severity, String& detail) {
  condition = "";
  severity = "";
  detail = "";

  String reason;
  if (validateSamples(samples, sampleCount, reason)) {
    condition = validationConditionName(reason);
    if (reason.startsWith("LEADS_OFF")) {
      severity = "CRITICAL";
    } else {
      severity = "INFO";
    }
    detail = validationDetailText(reason);
    return;
  }

  String bpmDetail;
  float bpm = 0.0f;
  float cv = 0.0f;
  int peakCount = 0;
  float maxGapMs = 0.0f;
  float minGapMs = 0.0f;
  estimateBpmFromWindow(samples, sampleCount, bpm, cv, peakCount, maxGapMs, minGapMs, bpmDetail);

  if (peakCount < 4) {
    condition = "Insufficient beats";
    severity = "INFO";
    detail = "Need more data";
    return;
  }

  if (bpm < 10.0f) {
    condition = "Asystole";
    severity = "CRITICAL";
    detail = "No detectable beats";
    return;
  }

  if (maxGapMs > 3000.0f) {
    condition = "Sinus Arrest";
    severity = "CRITICAL";
    detail = "gap=" + String(maxGapMs, 0) + " ms, " + bpmDetail;
    return;
  }

  if (maxGapMs > 1400.0f && (maxGapMs > (1.6f * (60000.0f / (bpm + 1e-9f))))) {
    condition = "Sinus Pause";
    severity = "WARNING";
    detail = "gap=" + String(maxGapMs, 0) + " ms, " + bpmDetail;
    return;
  }

  if (bpm >= 150.0f && bpm <= 250.0f && cv < 0.05f) {
    condition = "SVT";
    severity = "WARNING";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  if (bpm > 100.0f) {
    condition = "Sinus Tachycardia";
    severity = "WARNING";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  if (bpm < 60.0f) {
    condition = "Sinus Bradycardia";
    severity = "WARNING";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  if (bpm >= 50.0f && bpm <= 105.0f && cv >= 0.05f && cv <= 0.18f) {
    condition = "Sinus Arrhythmia";
    severity = "INFO";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  condition = "Normal Sinus Rhythm";
  severity = "NORMAL";
  detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
}

bool validateSamples(const uint16_t* samples, int sampleCount, String& reason) {
  reason = "";

  uint16_t minV = UINT16_MAX;
  uint16_t maxV = 0;
  uint32_t zeroCount = 0;
  uint32_t clipCount = 0;
  uint32_t spikeCount = 0;

  for (int i = 0; i < sampleCount; i++) {
    uint16_t value = samples[i];
    if (value == 0) zeroCount++;
    if (value <= 110 || value >= 3890) clipCount++;
    if (value < minV) minV = value;
    if (value > maxV) maxV = value;

    if (i > 0) {
      int delta = abs((int)value - (int)samples[i - 1]);
      if (delta > 800) spikeCount++;
    }
  }

  float zeroRatio = (float)zeroCount / (float)sampleCount;
  float clipRatio = (float)clipCount / (float)sampleCount;
  uint16_t ptp = maxV - minV;

  if (zeroRatio > 0.15f) {
    reason = "TOO_MANY_ZERO_SAMPLES=" + String(zeroRatio, 2);
  } else if (clipRatio > 0.02f) {
    reason = "CLIPPED_SIGNAL=" + String(clipRatio, 2);
  } else if (ptp < 80) {
    reason = "LOW_AMPLITUDE=" + String(ptp);
  } else if (spikeCount > (sampleCount / 8)) {
    float spikeRatio = (float)spikeCount / (float)sampleCount;
    reason = "NOISY_SIGNAL=" + String(spikeRatio, 2);
  }

  return reason.length() > 0;
}

bool doPost(const String& payload, uint32_t seq) {
  if (WiFi.status() != WL_CONNECTED) return false;

  http.end();
  delay(5);

  if (!http.begin(client, API_URL)) {
    Serial.println("POST FAILED: Could not connect to server");
    return false;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("Connection", "keep-alive");
  http.setTimeout(10000);
  http.setConnectTimeout(5000);

  int code = http.POST(payload);
  bool ok = (code == 200 || code == 201);

  if (ok) {
    Serial.println("POST: " + String(code) + " seq=" + String(seq) +
                   " queue=" + String(uxQueueMessagesWaiting(blockQueue)));
  } else if (code > 0) {
    Serial.println("POST: " + String(code) + " seq=" + String(seq));
    if (code >= 400) {
      String response = http.getString();
      Serial.println("ERR: " + response.substring(0, 100));
    }
  } else {
    String errMsg = http.errorToString(code);
    Serial.println("POST FAILED (" + String(code) + "): " + errMsg);
  }

  http.end();
  return ok;
}

void sendTask(void* param) {
  Block blk;

  for (;;) {
    if (xQueueReceive(blockQueue, &blk, portMAX_DELAY) == pdTRUE) {
      if (WiFi.status() != WL_CONNECTED) {
        Serial.println("[HTTP] WiFi down - drop seq=" + String(blk.seq));
        continue;
      }

      uint32_t sampleCount = 0;
      uint32_t latestSeq = 0;
      String condition;
      String severity;
      String detail;
      if (copyAnalysisWindow(analysisSnapshot, sampleCount, latestSeq)) {
        analyzeSamples(analysisSnapshot, ANALYSIS_WINDOW_SIZE, condition, severity, detail);
      } else {
        condition = "Warming up";
        severity = "INFO";
        detail = String(sampleCount / WINDOW_SIZE) + "/5 seconds collected";
      }

      Serial.println("[ECG] seq=" + String(blk.seq) +
                     " deviceId=" + String(blk.deviceId) +
                     " detected=" + condition +
                     " severity=" + severity +
                     " note=" + detail);

      if (severity == "WARNING") {
        Serial.println("[WARN] seq=" + String(blk.seq) +
                       " detected=" + condition +
                       " note=" + detail);
      }

      String payload = buildPayload(blk);
      if (!doPost(payload, blk.seq)) {
        vTaskDelay(pdMS_TO_TICKS(250));
        doPost(payload, blk.seq);
      }
    }
  }
}

// ============================================================
// RUNTIME USER SYNC (PULL FROM BACKEND)
// ============================================================
void syncUserIdFromBackend() {
  if (WiFi.status() != WL_CONNECTED) return;

  unsigned long now = millis();
  unsigned long effectiveInterval =
      (strcmp(userId, deviceId) == 0) ? 3000UL : USER_SYNC_INTERVAL_MS;
  if (lastUserSyncMs != 0 && (now - lastUserSyncMs) < effectiveInterval) return;
  lastUserSyncMs = now;

  WiFiClientSecure cfgClient;
  cfgClient.setInsecure();
  HTTPClient cfgHttp;
  String url = String(WIFI_CFG_DEVICE_URL) + String(deviceId);

  if (!cfgHttp.begin(cfgClient, url)) {
    Serial.println("[CFG] Runtime sync: begin failed");
    return;
  }

  cfgHttp.setTimeout(5000);
  cfgHttp.setConnectTimeout(3000);

  int code = cfgHttp.GET();
  if (code != 200) {
    Serial.println("[CFG] Runtime sync: GET code=" + String(code));
    cfgHttp.end();
    return;
  }

  String body = cfgHttp.getString();
  cfgHttp.end();

  DynamicJsonDocument doc(1024);
  DeserializationError err = deserializeJson(doc, body);
  if (err) {
    Serial.println("[CFG] Runtime sync: invalid JSON");
    return;
  }

  String backendUserId = doc["data"]["userId"] | "";
  backendUserId.trim();
  if (backendUserId.length() == 0) return;

  if (backendUserId != String(userId)) {
    strncpy(userId, backendUserId.c_str(), MAX_DEVICE_ID_LEN - 1);
    userId[MAX_DEVICE_ID_LEN - 1] = '\0';
    saveUserId(userId);
    Serial.println("[CFG] Runtime sync: userId updated to " + String(userId));
  } else {
    Serial.println("[CFG] Runtime sync: userId already current");
  }
}

// ============================================================
// SETUP
// ============================================================
void setup() {
  Serial.begin(115200);

  pinMode(LO_PLUS_PIN, INPUT);
  pinMode(LO_MINUS_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  loadDeviceId();
  Serial.println("[CFG] Active userId: " + String(userId));
  Serial.println("[CFG] Active deviceId: " + String(deviceId));

  // Forget old WiFi on hardware reset only (EN/reset button).
  // Normal disconnect/reconnect does not reboot, so credentials stay.
  esp_reset_reason_t reason = esp_reset_reason();
  Serial.println("[SYS] Reset reason: " + String(resetReasonToString(reason)));
  if (reason == ESP_RST_EXT || reason == ESP_RST_POWERON) {
    Serial.println("[SYS] Reset detected -> forgetting old WiFi");
    clearWifiCredentials();
  }

  WiFi.setAutoReconnect(true);
  WiFi.persistent(true);
  WiFi.setSleep(false);

  bool wifiConnected = connectSavedWiFi();
  if (!wifiConnected) {
    startAP();
  }
  startServer();

  client.setInsecure();
  http.setReuse(true);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  analogSetPinAttenuation(ECG_PIN, ADC_11db);

  blockQueue = xQueueCreate(QUEUE_DEPTH, sizeof(Block));
  if (blockQueue == NULL) {
    Serial.println("[ERROR] Queue create failed");
    while (true) delay(1000);
  }

  xTaskCreatePinnedToCore(/*
 * ESP32 ECG v8.1 — Flutter Controlled WiFi Config (Stable Version)
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <esp_system.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>

// -------------------- CONFIG --------------------
#define API_URL "https://api-for-ecg.onrender.com/api/ecg"
#define WIFI_CFG_DEVICE_URL "https://api-for-ecg.onrender.com/api/wifi-config/device/"
#define DEFAULT_DEVICE_ID "ESP_ECG_123"
#define DEFAULT_USER_ID ""
#define MAX_DEVICE_ID_LEN 32

#define ECG_PIN 36
#define LO_PLUS_PIN 18
#define LO_MINUS_PIN 5
#define LED_PIN 2

#define SAMPLE_RATE 360
#define SAMPLE_INTERVAL_US 2778
#define WINDOW_SIZE 360
#define ANALYSIS_WINDOW_SIZE 1800
#define QUEUE_DEPTH 10

// -------------------- GLOBALS --------------------
WebServer server(80);
Preferences prefs;

char deviceId[MAX_DEVICE_ID_LEN] = DEFAULT_DEVICE_ID;
char userId[MAX_DEVICE_ID_LEN] = DEFAULT_USER_ID;

WiFiClientSecure client;
HTTPClient http;

struct Block {
  uint16_t data[WINDOW_SIZE];
  uint32_t seq;
  bool lo;
  char userId[MAX_DEVICE_ID_LEN];
  char deviceId[MAX_DEVICE_ID_LEN];
};

uint16_t buffers[2][WINDOW_SIZE];
uint16_t analysisWindow[ANALYSIS_WINDOW_SIZE];
uint16_t analysisSnapshot[ANALYSIS_WINDOW_SIZE];
volatile int activeBuffer = 0;
volatile int sampleIndex = 0;
volatile bool blockReady = false;
volatile bool leadsOff = false;
volatile uint32_t blockSeq = 0;
volatile uint32_t analysisWriteIndex = 0;
volatile uint32_t analysisSampleCount = 0;
volatile uint32_t analysisLatestSeq = 0;

QueueHandle_t blockQueue = NULL;
uint32_t queueOverflows = 0;

unsigned long lastUserSyncMs = 0;
const unsigned long USER_SYNC_INTERVAL_MS = 15000;

String reconnectSsid = "";
String reconnectPass = "";
bool hasReconnectCreds = false;
unsigned long lastReconnectAttemptMs = 0;
const unsigned long RECONNECT_INTERVAL_MS = 5000;

// Timer
hw_timer_t *timer = NULL;
portMUX_TYPE timerMux = portMUX_INITIALIZER_UNLOCKED;
portMUX_TYPE analysisMux = portMUX_INITIALIZER_UNLOCKED;

// ============================================================
// TIMER ISR (Perfect 360Hz)
// ============================================================
void IRAM_ATTR onTimer() {
  portENTER_CRITICAL_ISR(&timerMux);

  leadsOff = (digitalRead(LO_PLUS_PIN) == HIGH ||
              digitalRead(LO_MINUS_PIN) == HIGH);

  buffers[activeBuffer][sampleIndex] =
      leadsOff ? 0 : (uint16_t)analogRead(ECG_PIN);
  sampleIndex++;

  if (sampleIndex >= WINDOW_SIZE) {
    sampleIndex = 0;
    activeBuffer = 1 - activeBuffer;
    blockSeq++;
    blockReady = true;
  }

  portEXIT_CRITICAL_ISR(&timerMux);
}

// ============================================================
// DEVICE ID
// ============================================================
void loadDeviceId() {
  prefs.begin("ecg_cfg", true);
  String id = prefs.getString("device_id", DEFAULT_DEVICE_ID);
  String uid = prefs.getString("user_id", "");
  prefs.end();

  id.toCharArray(deviceId, MAX_DEVICE_ID_LEN);
  uid.toCharArray(userId, MAX_DEVICE_ID_LEN);

  // Keep backward compatibility: if userId not set, mirror deviceId.
  if (strlen(userId) == 0) {
    strncpy(userId, deviceId, MAX_DEVICE_ID_LEN - 1);
    userId[MAX_DEVICE_ID_LEN - 1] = '\0';
  }
}

void saveDeviceId(const char* id) {
  prefs.begin("ecg_cfg", false);
  prefs.putString("device_id", id);
  prefs.end();
}

void saveUserId(const char* id) {
  prefs.begin("ecg_cfg", false);
  prefs.putString("user_id", id);
  prefs.end();
}

void saveWifiCredentials(const char* ssid, const char* password) {
  prefs.begin("ecg_cfg", false);
  prefs.putString("wifi_ssid", ssid);
  prefs.putString("wifi_pass", password);
  prefs.end();
}

void clearWifiCredentials() {
  prefs.begin("ecg_cfg", false);
  prefs.remove("wifi_ssid");
  prefs.remove("wifi_pass");
  prefs.end();

  reconnectSsid = "";
  reconnectPass = "";
  hasReconnectCreds = false;

  Serial.println("[WiFi] Saved credentials cleared");
}

const char* resetReasonToString(esp_reset_reason_t reason) {
  switch (reason) {
    case ESP_RST_UNKNOWN: return "UNKNOWN";
    case ESP_RST_POWERON: return "POWERON";
    case ESP_RST_EXT: return "EXT";
    case ESP_RST_SW: return "SW";
    case ESP_RST_PANIC: return "PANIC";
    case ESP_RST_INT_WDT: return "INT_WDT";
    case ESP_RST_TASK_WDT: return "TASK_WDT";
    case ESP_RST_WDT: return "WDT";
    case ESP_RST_DEEPSLEEP: return "DEEPSLEEP";
    case ESP_RST_BROWNOUT: return "BROWNOUT";
    case ESP_RST_SDIO: return "SDIO";
    default: return "OTHER";
  }
}

bool loadWifiCredentials(String& ssid, String& password) {
  prefs.begin("ecg_cfg", true);
  ssid = prefs.getString("wifi_ssid", "");
  password = prefs.getString("wifi_pass", "");
  prefs.end();
  return ssid.length() > 0 && password.length() > 0;
}

bool connectSavedWiFi() {
  String ssid;
  String password;

  if (!loadWifiCredentials(ssid, password)) {
    Serial.println("[WiFi] No saved credentials found");
    return false;
  }

  Serial.println("[WiFi] Connecting to saved network: " + ssid);

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), password.c_str());

  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 20) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected!");
    Serial.println(WiFi.localIP());
    digitalWrite(LED_PIN, HIGH);
    reconnectSsid = ssid;
    reconnectPass = password;
    hasReconnectCreds = true;
    return true;
  }

  Serial.println("\n[WiFi] Saved network failed, will use AP mode");
  return false;
}

void attemptReconnectIfNeeded() {
  if (WiFi.status() == WL_CONNECTED) return;

  unsigned long now = millis();
  if ((now - lastReconnectAttemptMs) < RECONNECT_INTERVAL_MS) return;
  lastReconnectAttemptMs = now;

  if (!hasReconnectCreds) {
    String ssid;
    String password;
    if (loadWifiCredentials(ssid, password)) {
      reconnectSsid = ssid;
      reconnectPass = password;
      hasReconnectCreds = true;
    }
  }

  if (!hasReconnectCreds) return;

  Serial.println("[WiFi] Reconnecting...");
  WiFi.mode(WIFI_STA);
  WiFi.disconnect(false, false);
  delay(50);
  WiFi.begin(reconnectSsid.c_str(), reconnectPass.c_str());
}

// ============================================================
// START AP MODE
// ============================================================
void startAP() {
  WiFi.mode(WIFI_AP);
  WiFi.softAP("ECG_Setup", "12345678");

  Serial.println("AP Started");
  Serial.println(WiFi.softAPIP());
}

// ============================================================
// WIFI CONFIG API
// ============================================================
void handleWifiConfig() {
  if (!server.hasArg("plain")) {
    server.send(400, "application/json", "{\"error\":\"No data\"}");
    return;
  }

  String body = server.arg("plain");
  Serial.println("Received: " + body);

  DynamicJsonDocument doc(512);
  deserializeJson(doc, body);

  String ssid = doc["ssid"];
  String password = doc["password"];
  String newDeviceId = doc["deviceId"];
  String newUserId = doc["userId"];
  bool hasSsid = ssid.length() > 0;
  bool hasPassword = password.length() > 0;
  bool hasWifiCreds = hasSsid && hasPassword;

  if (newDeviceId.length() > 0) {
    strncpy(deviceId, newDeviceId.c_str(), MAX_DEVICE_ID_LEN - 1);
    deviceId[MAX_DEVICE_ID_LEN - 1] = '\0';
    saveDeviceId(deviceId);
  }

  if (newUserId.length() > 0) {
    strncpy(userId, newUserId.c_str(), MAX_DEVICE_ID_LEN - 1);
    userId[MAX_DEVICE_ID_LEN - 1] = '\0';
    saveUserId(userId);
  } else {
    // Do NOT overwrite existing userId on ID-only/device-only requests.
    // Only fallback to deviceId if userId is actually empty.
    if (strlen(userId) == 0) {
      strncpy(userId, deviceId, MAX_DEVICE_ID_LEN - 1);
      userId[MAX_DEVICE_ID_LEN - 1] = '\0';
      saveUserId(userId);
    }
  }

  // ID-only update path: do not touch WiFi connection state.
  // WiFi setup is allowed only when BOTH ssid and password are provided.
  if (!hasWifiCreds) {
    if (hasSsid != hasPassword) {
      Serial.println("[CFG] Partial WiFi credentials received; ignoring WiFi change");
    }

    String resp = "{";
    resp += "\"status\":\"ids_updated\",";
    resp += "\"deviceId\":\"" + String(deviceId) + "\",";
    resp += "\"userId\":\"" + String(userId) + "\",";
    resp += "\"connected\":" + String(WiFi.status() == WL_CONNECTED ? "true" : "false");
    resp += "}";

    server.send(200, "application/json", resp);
    Serial.println("[CFG] IDs updated without WiFi reconnect");
    return;
  }

  // Respond FIRST
  server.send(200, "application/json", "{\"status\":\"connecting\"}");

  delay(2000); // 🔥 Important (allow Flutter to finish)

  // Switch to STA
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid.c_str(), password.c_str());

  Serial.println("Connecting to WiFi...");

  // Wait connection
  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 20) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nConnected!");
    Serial.println(WiFi.localIP());
    digitalWrite(LED_PIN, HIGH);
    saveWifiCredentials(ssid.c_str(), password.c_str());
    reconnectSsid = ssid;
    reconnectPass = password;
    hasReconnectCreds = true;
  } else {
    Serial.println("\nFailed! Restarting AP...");
    startAP(); // fallback
    return;
  }

  // Stop AP AFTER connection
  WiFi.softAPdisconnect(true);
}

// ============================================================
// SERVER
// ============================================================
void startServer() {
  server.on("/wifi-config", HTTP_POST, handleWifiConfig);

  server.on("/status", HTTP_GET, []() {
    bool connected = WiFi.status() == WL_CONNECTED;
    server.send(200, "application/json",
      String("{\"connected\":") + (connected ? "true" : "false") + "}");
  });

  server.begin();
}

String buildPayload(const Block& blk) {
  String json = "{";
  json += "\"userId\":\"" + String(blk.userId) + "\",";
  json += "\"deviceId\":\"" + String(blk.deviceId) + "\",";
  json += "\"seq\":" + String(blk.seq) + ",";
  json += "\"sr\":" + String(SAMPLE_RATE) + ",";
  json += "\"lo\":" + String(blk.lo ? "true" : "false") + ",";
  json += "\"data\":[";

  for (int i = 0; i < WINDOW_SIZE; i++) {
    json += String(blk.data[i]);
    if (i < WINDOW_SIZE - 1) json += ",";
  }

  json += "]}";
  return json;
}

void appendAnalysisBlock(const Block& blk) {
  portENTER_CRITICAL(&analysisMux);
  for (int i = 0; i < WINDOW_SIZE; i++) {
    analysisWindow[analysisWriteIndex] = blk.data[i];
    analysisWriteIndex = (analysisWriteIndex + 1) % ANALYSIS_WINDOW_SIZE;
    if (analysisSampleCount < ANALYSIS_WINDOW_SIZE) {
      analysisSampleCount++;
    }
  }
  analysisLatestSeq = blk.seq;
  portEXIT_CRITICAL(&analysisMux);
}

bool copyAnalysisWindow(uint16_t* outSamples, uint32_t& sampleCount, uint32_t& latestSeq) {
  portENTER_CRITICAL(&analysisMux);
  sampleCount = analysisSampleCount;
  latestSeq = analysisLatestSeq;
  if (sampleCount < ANALYSIS_WINDOW_SIZE) {
    portEXIT_CRITICAL(&analysisMux);
    return false;
  }

  uint32_t start = analysisWriteIndex;
  for (int i = 0; i < ANALYSIS_WINDOW_SIZE; i++) {
    outSamples[i] = analysisWindow[(start + i) % ANALYSIS_WINDOW_SIZE];
  }
  portEXIT_CRITICAL(&analysisMux);
  return true;
}

String validationConditionName(const String& reason) {
  if (reason.startsWith("LEADS_OFF")) return "Poor signal quality";
  if (reason.startsWith("TOO_MANY_ZERO_SAMPLES")) return "Poor signal quality";
  if (reason.startsWith("CLIPPED_SIGNAL")) return "Poor signal quality";
  if (reason.startsWith("LOW_AMPLITUDE")) return "Poor signal quality";
  if (reason.startsWith("NOISY_SIGNAL")) return "Poor signal quality";
  return "Poor signal quality";
}

String validationDetailText(const String& reason) {
  if (reason.startsWith("LEADS_OFF")) return "Check electrode placement or connection";
  if (reason.startsWith("TOO_MANY_ZERO_SAMPLES=")) {
    String ratio = reason.substring(String("TOO_MANY_ZERO_SAMPLES=").length());
    return "zero ratio=" + ratio + " (threshold 15%)";
  }
  if (reason.startsWith("CLIPPED_SIGNAL=")) {
    String ratio = reason.substring(String("CLIPPED_SIGNAL=").length());
    return "clipping ratio=" + ratio + " (threshold 2%)";
  }
  if (reason.startsWith("LOW_AMPLITUDE=")) {
    String ptp = reason.substring(String("LOW_AMPLITUDE=").length());
    return "ptp=" + ptp + " (threshold 80)";
  }
  if (reason.startsWith("NOISY_SIGNAL=")) {
    String ratio = reason.substring(String("NOISY_SIGNAL=").length());
    return "noise ratio=" + ratio + " (threshold 12.5%)";
  }
  return "Check electrodes";
}

bool validateBlock(const Block& blk, String& reason) {
  reason = "";

  if (blk.lo) {
    reason = "LEADS_OFF";
    return true;
  }

  uint16_t minV = UINT16_MAX;
  uint16_t maxV = 0;
  uint32_t zeroCount = 0;
  uint32_t clipCount = 0;
  uint32_t spikeCount = 0;

  for (int i = 0; i < WINDOW_SIZE; i++) {
    uint16_t value = blk.data[i];
    if (value == 0) zeroCount++;
    if (value <= 110 || value >= 3890) clipCount++;
    if (value < minV) minV = value;
    if (value > maxV) maxV = value;

    if (i > 0) {
      int delta = abs((int)value - (int)blk.data[i - 1]);
      if (delta > 800) spikeCount++;
    }
  }

  float zeroRatio = (float)zeroCount / (float)WINDOW_SIZE;
  float clipRatio = (float)clipCount / (float)WINDOW_SIZE;
  uint16_t ptp = maxV - minV;

  if (zeroRatio > 0.15f) {
    reason = "TOO_MANY_ZERO_SAMPLES=" + String(zeroRatio, 2);
  } else if (clipRatio > 0.02f) {
    reason = "CLIPPED_SIGNAL=" + String(clipRatio, 2);
  } else if (ptp < 80) {
    reason = "LOW_AMPLITUDE=" + String(ptp);
  } else if (spikeCount > (WINDOW_SIZE / 8)) {
    float spikeRatio = (float)spikeCount / (float)WINDOW_SIZE;
    reason = "NOISY_SIGNAL=" + String(spikeRatio, 2);
  }

  return reason.length() > 0;
}

void estimateBpmFromWindow(const uint16_t* samples, int sampleCount, float& bpm, float& cv, int& peakCount, float& maxGapMs, float& minGapMs, String& detail) {
  long sum = 0;
  for (int i = 0; i < sampleCount; i++) {
    sum += samples[i];
  }

  float mean = (float)sum / (float)sampleCount;
  float centered[ANALYSIS_WINDOW_SIZE];
  float maxAbs = 0.0f;

  for (int i = 0; i < sampleCount; i++) {
    centered[i] = (float)samples[i] - mean;
    float absVal = fabs(centered[i]);
    if (absVal > maxAbs) maxAbs = absVal;
  }

  if (maxAbs < 30.0f) {
    detail = "signal too flat for bpm estimate";
    bpm = 0.0f;
    cv = 0.0f;
    peakCount = 0;
    maxGapMs = 0.0f;
    minGapMs = 0.0f;
    return;
  }

  float threshold = maxAbs * 0.45f;
  int peaks[8];
  peakCount = 0;
  int minDistance = SAMPLE_RATE / 4;
  int lastPeak = -minDistance;

  for (int i = 1; i < sampleCount - 1; i++) {
    if (centered[i] < threshold) continue;
    if (centered[i] <= centered[i - 1] || centered[i] < centered[i + 1]) continue;
    if ((i - lastPeak) < minDistance) continue;

    if (peakCount < 8) {
      peaks[peakCount++] = i;
      lastPeak = i;
    }
  }

  if (peakCount < 2) {
    detail = "insufficient peaks for bpm estimate";
    bpm = 0.0f;
    cv = 0.0f;
    maxGapMs = 0.0f;
    minGapMs = 0.0f;
    return;
  }

  float rrSum = 0.0f;
  float rrSqSum = 0.0f;
  maxGapMs = 0.0f;
  minGapMs = 3000.0f;
  for (int i = 1; i < peakCount; i++) {
    float gapSamples = (float)(peaks[i] - peaks[i - 1]);
    float gapMs = (gapSamples / (float)SAMPLE_RATE) * 1000.0f;
    rrSum += gapSamples;
    rrSqSum += gapSamples * gapSamples;
    if (gapMs > maxGapMs) maxGapMs = gapMs;
    if (gapMs < minGapMs) minGapMs = gapMs;
  }

  float meanSamples = rrSum / (float)(peakCount - 1);
  if (meanSamples <= 0.0f) {
    detail = "invalid rr interval";
    bpm = 0.0f;
    cv = 0.0f;
    return;
  }

  float rrVariance = (rrSqSum / (float)(peakCount - 1)) - (meanSamples * meanSamples);
  if (rrVariance < 0.0f) rrVariance = 0.0f;
  cv = sqrt(rrVariance) / (meanSamples + 1e-9f);
  bpm = 60.0f * (float)SAMPLE_RATE / meanSamples;
  detail = "peaks=" + String(peakCount) + ", bpm=" + String(bpm, 1) + ", cv=" + String(cv, 3);
}

void analyzeSamples(const uint16_t* samples, int sampleCount, String& condition, String& severity, String& detail) {
  condition = "";
  severity = "";
  detail = "";

  String reason;
  if (validateSamples(samples, sampleCount, reason)) {
    condition = validationConditionName(reason);
    if (reason.startsWith("LEADS_OFF")) {
      severity = "CRITICAL";
    } else {
      severity = "INFO";
    }
    detail = validationDetailText(reason);
    return;
  }

  String bpmDetail;
  float bpm = 0.0f;
  float cv = 0.0f;
  int peakCount = 0;
  float maxGapMs = 0.0f;
  float minGapMs = 0.0f;
  estimateBpmFromWindow(samples, sampleCount, bpm, cv, peakCount, maxGapMs, minGapMs, bpmDetail);

  if (peakCount < 4) {
    condition = "Insufficient beats";
    severity = "INFO";
    detail = "Need more data";
    return;
  }

  if (bpm < 10.0f) {
    condition = "Asystole";
    severity = "CRITICAL";
    detail = "No detectable beats";
    return;
  }

  if (maxGapMs > 3000.0f) {
    condition = "Sinus Arrest";
    severity = "CRITICAL";
    detail = "gap=" + String(maxGapMs, 0) + " ms, " + bpmDetail;
    return;
  }

  if (maxGapMs > 1400.0f && (maxGapMs > (1.6f * (60000.0f / (bpm + 1e-9f))))) {
    condition = "Sinus Pause";
    severity = "WARNING";
    detail = "gap=" + String(maxGapMs, 0) + " ms, " + bpmDetail;
    return;
  }

  if (bpm >= 150.0f && bpm <= 250.0f && cv < 0.05f) {
    condition = "SVT";
    severity = "WARNING";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  if (bpm > 100.0f) {
    condition = "Sinus Tachycardia";
    severity = "WARNING";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  if (bpm < 60.0f) {
    condition = "Sinus Bradycardia";
    severity = "WARNING";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  if (bpm >= 50.0f && bpm <= 105.0f && cv >= 0.05f && cv <= 0.18f) {
    condition = "Sinus Arrhythmia";
    severity = "INFO";
    detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
    return;
  }

  condition = "Normal Sinus Rhythm";
  severity = "NORMAL";
  detail = "HR=" + String(bpm, 1) + " bpm, " + bpmDetail;
}

bool validateSamples(const uint16_t* samples, int sampleCount, String& reason) {
  reason = "";

  uint16_t minV = UINT16_MAX;
  uint16_t maxV = 0;
  uint32_t zeroCount = 0;
  uint32_t clipCount = 0;
  uint32_t spikeCount = 0;

  for (int i = 0; i < sampleCount; i++) {
    uint16_t value = samples[i];
    if (value == 0) zeroCount++;
    if (value <= 110 || value >= 3890) clipCount++;
    if (value < minV) minV = value;
    if (value > maxV) maxV = value;

    if (i > 0) {
      int delta = abs((int)value - (int)samples[i - 1]);
      if (delta > 800) spikeCount++;
    }
  }

  float zeroRatio = (float)zeroCount / (float)sampleCount;
  float clipRatio = (float)clipCount / (float)sampleCount;
  uint16_t ptp = maxV - minV;

  if (zeroRatio > 0.15f) {
    reason = "TOO_MANY_ZERO_SAMPLES=" + String(zeroRatio, 2);
  } else if (clipRatio > 0.02f) {
    reason = "CLIPPED_SIGNAL=" + String(clipRatio, 2);
  } else if (ptp < 80) {
    reason = "LOW_AMPLITUDE=" + String(ptp);
  } else if (spikeCount > (sampleCount / 8)) {
    float spikeRatio = (float)spikeCount / (float)sampleCount;
    reason = "NOISY_SIGNAL=" + String(spikeRatio, 2);
  }

  return reason.length() > 0;
}

bool doPost(const String& payload, uint32_t seq) {
  if (WiFi.status() != WL_CONNECTED) return false;

  http.end();
  delay(5);

  if (!http.begin(client, API_URL)) {
    Serial.println("POST FAILED: Could not connect to server");
    return false;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("Connection", "keep-alive");
  http.setTimeout(10000);
  http.setConnectTimeout(5000);

  int code = http.POST(payload);
  bool ok = (code == 200 || code == 201);

  if (ok) {
    Serial.println("POST: " + String(code) + " seq=" + String(seq) +
                   " queue=" + String(uxQueueMessagesWaiting(blockQueue)));
  } else if (code > 0) {
    Serial.println("POST: " + String(code) + " seq=" + String(seq));
    if (code >= 400) {
      String response = http.getString();
      Serial.println("ERR: " + response.substring(0, 100));
    }
  } else {
    String errMsg = http.errorToString(code);
    Serial.println("POST FAILED (" + String(code) + "): " + errMsg);
  }

  http.end();
  return ok;
}

void sendTask(void* param) {
  Block blk;

  for (;;) {
    if (xQueueReceive(blockQueue, &blk, portMAX_DELAY) == pdTRUE) {
      if (WiFi.status() != WL_CONNECTED) {
        Serial.println("[HTTP] WiFi down - drop seq=" + String(blk.seq));
        continue;
      }

      uint32_t sampleCount = 0;
      uint32_t latestSeq = 0;
      String condition;
      String severity;
      String detail;
      if (copyAnalysisWindow(analysisSnapshot, sampleCount, latestSeq)) {
        analyzeSamples(analysisSnapshot, ANALYSIS_WINDOW_SIZE, condition, severity, detail);
      } else {
        condition = "Warming up";
        severity = "INFO";
        detail = String(sampleCount / WINDOW_SIZE) + "/5 seconds collected";
      }

      Serial.println("[ECG] seq=" + String(blk.seq) +
                     " deviceId=" + String(blk.deviceId) +
                     " detected=" + condition +
                     " severity=" + severity +
                     " note=" + detail);

      if (severity == "WARNING") {
        Serial.println("[WARN] seq=" + String(blk.seq) +
                       " detected=" + condition +
                       " note=" + detail);
      }

      String payload = buildPayload(blk);
      if (!doPost(payload, blk.seq)) {
        vTaskDelay(pdMS_TO_TICKS(250));
        doPost(payload, blk.seq);
      }
    }
  }
}

// ============================================================
// RUNTIME USER SYNC (PULL FROM BACKEND)
// ============================================================
void syncUserIdFromBackend() {
  if (WiFi.status() != WL_CONNECTED) return;

  unsigned long now = millis();
  unsigned long effectiveInterval =
      (strcmp(userId, deviceId) == 0) ? 3000UL : USER_SYNC_INTERVAL_MS;
  if (lastUserSyncMs != 0 && (now - lastUserSyncMs) < effectiveInterval) return;
  lastUserSyncMs = now;

  WiFiClientSecure cfgClient;
  cfgClient.setInsecure();
  HTTPClient cfgHttp;
  String url = String(WIFI_CFG_DEVICE_URL) + String(deviceId);

  if (!cfgHttp.begin(cfgClient, url)) {
    Serial.println("[CFG] Runtime sync: begin failed");
    return;
  }

  cfgHttp.setTimeout(5000);
  cfgHttp.setConnectTimeout(3000);

  int code = cfgHttp.GET();
  if (code != 200) {
    Serial.println("[CFG] Runtime sync: GET code=" + String(code));
    cfgHttp.end();
    return;
  }

  String body = cfgHttp.getString();
  cfgHttp.end();

  DynamicJsonDocument doc(1024);
  DeserializationError err = deserializeJson(doc, body);
  if (err) {
    Serial.println("[CFG] Runtime sync: invalid JSON");
    return;
  }

  String backendUserId = doc["data"]["userId"] | "";
  backendUserId.trim();
  if (backendUserId.length() == 0) return;

  if (backendUserId != String(userId)) {
    strncpy(userId, backendUserId.c_str(), MAX_DEVICE_ID_LEN - 1);
    userId[MAX_DEVICE_ID_LEN - 1] = '\0';
    saveUserId(userId);
    Serial.println("[CFG] Runtime sync: userId updated to " + String(userId));
  } else {
    Serial.println("[CFG] Runtime sync: userId already current");
  }
}

// ============================================================
// SETUP
// ============================================================
void setup() {
  Serial.begin(115200);

  pinMode(LO_PLUS_PIN, INPUT);
  pinMode(LO_MINUS_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  loadDeviceId();
  Serial.println("[CFG] Active userId: " + String(userId));
  Serial.println("[CFG] Active deviceId: " + String(deviceId));

  // Forget old WiFi on hardware reset only (EN/reset button).
  // Normal disconnect/reconnect does not reboot, so credentials stay.
  esp_reset_reason_t reason = esp_reset_reason();
  Serial.println("[SYS] Reset reason: " + String(resetReasonToString(reason)));
  if (reason == ESP_RST_EXT || reason == ESP_RST_POWERON) {
    Serial.println("[SYS] Reset detected -> forgetting old WiFi");
    clearWifiCredentials();
  }

  WiFi.setAutoReconnect(true);
  WiFi.persistent(true);
  WiFi.setSleep(false);

  bool wifiConnected = connectSavedWiFi();
  if (!wifiConnected) {
    startAP();
  }
  startServer();

  client.setInsecure();
  http.setReuse(true);

  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);
  analogSetPinAttenuation(ECG_PIN, ADC_11db);

  blockQueue = xQueueCreate(QUEUE_DEPTH, sizeof(Block));
  if (blockQueue == NULL) {
    Serial.println("[ERROR] Queue create failed");
    while (true) delay(1000);
  }

  xTaskCreatePinnedToCore(
    sendTask,
    "SendTask",
    8192,
    NULL,
    1,
    NULL,
    0
  );

  // Timer setup
  timer = timerBegin(0, 80, true);
  timerAttachInterrupt(timer, &onTimer, true);
  timerAlarmWrite(timer, SAMPLE_INTERVAL_US, true);
  timerAlarmEnable(timer);
}

// ============================================================
// LOOP
// ============================================================
void loop() {
  server.handleClient();
  syncUserIdFromBackend();
  attemptReconnectIfNeeded();

  if (blockReady) {
    int sendBuf = 0;
    uint32_t seqToSend = 0;
    bool lo = false;

    portENTER_CRITICAL(&timerMux);
    sendBuf = 1 - activeBuffer;
    blockReady = false;
    seqToSend = blockSeq;
    lo = leadsOff;
    portEXIT_CRITICAL(&timerMux);

    Block blk;
    memcpy(blk.data, buffers[sendBuf], WINDOW_SIZE * sizeof(uint16_t));
    blk.seq = seqToSend;
    blk.lo = lo;

    strncpy(blk.userId, userId, MAX_DEVICE_ID_LEN - 1);
    blk.userId[MAX_DEVICE_ID_LEN - 1] = '\0';
    strncpy(blk.deviceId, deviceId, MAX_DEVICE_ID_LEN - 1);
    blk.deviceId[MAX_DEVICE_ID_LEN - 1] = '\0';

    appendAnalysisBlock(blk);

    if (xQueueSend(blockQueue, &blk, 0) != pdTRUE) {
      queueOverflows++;
      Serial.println("[Queue] OVERFLOW seq=" + String(seqToSend) +
                     " total=" + String(queueOverflows));
    }
  }

  delay(1);
}

    sendTask,
    "SendTask",
    8192,
    NULL,
    1,
    NULL,
    0
  );

  // Timer setup
  timer = timerBegin(0, 80, true);
  timerAttachInterrupt(timer, &onTimer, true);
  timerAlarmWrite(timer, SAMPLE_INTERVAL_US, true);
  timerAlarmEnable(timer);
}

// ============================================================
// LOOP
// ============================================================
void loop() {
  server.handleClient();
  syncUserIdFromBackend();
  attemptReconnectIfNeeded();

  if (blockReady) {
    int sendBuf = 0;
    uint32_t seqToSend = 0;
    bool lo = false;

    portENTER_CRITICAL(&timerMux);
    sendBuf = 1 - activeBuffer;
    blockReady = false;
    seqToSend = blockSeq;
    lo = leadsOff;
    portEXIT_CRITICAL(&timerMux);

    Block blk;
    memcpy(blk.data, buffers[sendBuf], WINDOW_SIZE * sizeof(uint16_t));
    blk.seq = seqToSend;
    blk.lo = lo;

    strncpy(blk.userId, userId, MAX_DEVICE_ID_LEN - 1);
    blk.userId[MAX_DEVICE_ID_LEN - 1] = '\0';
    strncpy(blk.deviceId, deviceId, MAX_DEVICE_ID_LEN - 1);
    blk.deviceId[MAX_DEVICE_ID_LEN - 1] = '\0';

    appendAnalysisBlock(blk);

    if (xQueueSend(blockQueue, &blk, 0) != pdTRUE) {
      queueOverflows++;
      Serial.println("[Queue] OVERFLOW seq=" + String(seqToSend) +
                     " total=" + String(queueOverflows));
    }
  }

  delay(1);
}

  "pagination": {
    "currentPage": 1,
    "totalPages": 10,
    "totalRecords": 100
  }
}
```

---

## Shopping/Cart APIs

### 1. Get Public Books
**Endpoint:** `GET /api/users/books`

**Authentication:** Not Required

**Description:** Fetch all publicly available books for browsing.

**Query Parameters:**
```
page: <number> (optional)
limit: <number> (optional)
category: <string> (optional)
priceMin: <number> (optional)
priceMax: <number> (optional)
search: <string> (optional)
bookType: <string> (optional, values: Old Book, New Book)
universityId: <string> (optional, filters by university ObjectId)
collegeId: <string> (optional, filters by college ObjectId)
departmentId: <string> (optional, filters by department ObjectId)
branchId: <string> (optional, filters by branch ObjectId)
semester: <number> (optional, filters by academic semester)
itemType: <string> (optional, values: book | bundle | all — default: all)
bundleType: <string> (optional, values: admin | student — filters bundles when returned)
status: <string> (optional, filters bundle status when `itemType=bundle`)
```

**Filter Behavior:**
- `bookType` applies an exact-match filter on the book's `bookType` field.
- Use `bookType=Old Book` to fetch used books and `bookType=New Book` to fetch new books.
- `universityId`, `collegeId`, `departmentId`, and `branchId` are exact-match academic hierarchy filters.
- `semester` matches books whose `academicDistribution.semesters` includes the given semester.
 - `itemType` controls which items are returned: `book` returns only books, `bundle` returns only bundles, and `all` (or omitted) returns both books and bundles.
 - When requesting bundles (`itemType=bundle` or `itemType=all`), you can narrow bundle results using `bundleType` (for example `admin`) and `status` (for example `active`).

**Success Response (200):**
```json
{
  "success": true,
  "message": "Books fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Mathematics - Advanced Algebra",
      "author": "John Smith",
      "publisherName": "XYZ Publishers",
      "isbn": "978-3-16-148410-0",
      "bookType": "Textbook",
      "language": "English",
      "edition": "2nd",
      "originalPrice": 599,
      "sellingPrice": 399,
      "stock": 50,
      "coverImage": "image_url",
      "status": "Active"
    }
  ]
}
```

---

### 2. Get Books for Logged-In Student
**Endpoint:** `GET /api/users/books/academic`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Fetch books relevant to student's academic branch and semester.

**Query Parameters:**
```
semester: <number> (optional)
branch: <string> (optional)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Academic books fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Advanced Mathematics",
      "author": "John Smith",
      "publisherName": "XYZ Publishers",
      "originalPrice": 599,
      "sellingPrice": 399,
      "academicDistribution": {
        "semester": 5,
        "branch": "Computer Science"
      }
    }
  ]
}
```

---

### 2A. Get Book Details By ID (Admin/User)
**Endpoint:** `GET /api/books/:id`

**Authentication:** Required (JWT Token)
**Role:** admin, user

**Description:** Fetch complete details of one book by ID, including enriched academic distribution hierarchy.

**URL Parameters:**
```
id: <book_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "title": "Advanced Mathematics",
    "author": "John Smith",
    "publisherId": "507f1f77bcf86cd799439099",
    "publisherName": "XYZ Publishers",
    "isbn": "978-3-16-148410-0",
    "bookType": "New Book",
    "language": "English",
    "edition": "2nd",
    "originalPrice": 599,
    "sellingPrice": 399,
    "stock": 50,
    "coverImage": "https://ik.imagekit.io/your_imagekit_id/books/advanced-math-1715151515.jpg",
    "status": "Active",
    "academicDistribution": [
      {
        "branchId": "507f1f77bcf86cd799439201",
        "branchName": "Computer Science",
        "departmentId": "507f1f77bcf86cd799439301",
        "departmentName": "Engineering",
        "collegeId": "507f1f77bcf86cd799439401",
        "collegeName": "IIT Mumbai",
        "universityId": "507f1f77bcf86cd799439501",
        "universityName": "Mumbai University",
        "semesters": [1, 2, 3]
      }
    ],
    "createdAt": "2026-05-08T10:30:00Z",
    "updatedAt": "2026-05-08T10:30:00Z"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Book not found"
}
```

### 2B. Get Bundle Details By ID (Admin/User/Public)
**Endpoint:** `GET /api/books/bundles/:id`

**Authentication:** Required for admin/user route, not required for public route
**Role:** admin, user, student

**Description:** Fetch complete details of one bundle by ID, including enriched academic distribution hierarchy and the full list of books inside the bundle.

**Public Endpoint:** `GET /api/users/books/bundles/:id`

**URL Parameters:**
```
id: <bundle_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "607f1f77bcf86cd799439055",
    "title": "Computer Science Semester Bundle",
    "bundleType": "admin",
    "bundleImage": "https://ik.imagekit.io/your_imagekit_id/bundles/cs-bundle.jpg",
    "bundleOriginalPrice": 1899,
    "bundleSellingPrice": 1499,
    "totalBooks": 3,
    "bookIds": [
      "507f1f77bcf86cd799439011",
      "507f1f77bcf86cd799439012",
      "507f1f77bcf86cd799439013"
    ],
    "academicDistribution": [
      {
        "branchId": "507f1f77bcf86cd799439201",
        "branchName": "Computer Science",
        "departmentId": "507f1f77bcf86cd799439301",
        "departmentName": "Engineering",
        "collegeId": "507f1f77bcf86cd799439401",
        "collegeName": "IIT Mumbai",
        "universityId": "507f1f77bcf86cd799439501",
        "universityName": "Mumbai University",
        "semesters": [1, 2, 3]
      }
    ],
    "books": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "title": "Data Structures",
        "author": "Alice Johnson",
        "publisherName": "XYZ Publishers",
        "bookType": "New Book",
        "sellingPrice": 599,
        "coverImage": "https://ik.imagekit.io/your_imagekit_id/books/data-structures.jpg",
        "status": "Active"
      }
    ],
    "createdByAdminName": "Admin One",
    "status": "active",
    "createdAt": "2026-05-08T10:30:00Z",
    "updatedAt": "2026-05-08T10:30:00Z"
  }
}
```

**Error Response (404):**
```json
{
  "success": false,
  "message": "Bundle not found"
}
```

---

### 3. Add Item to Cart
**Endpoint:** `POST /api/users/cart`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Add a book to student's shopping cart.

**Request Body:**
```json
{
  "bookId": "507f1f77bcf86cd799439011",
  "quantity": 1
}
```

You can also add a bundle to the cart. Two supported ways:

1) Provide `bundleId` and `quantity`:

```json
{
  "bundleId": "60d5f9b2c2a3f84b1c8e4f11",
  "quantity": 1
}
```

2) Or provide the bundle id in `bookId` and set `bookSource` to `bundle`:

```json
{
  "bookId": "60d5f9b2c2a3f84b1c8e4f11",
  "bookSource": "bundle",
  "quantity": 1
}
```

cURL example (add bundle):

```bash
curl -X POST "https://api.example.com/api/users/cart" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"bundleId":"60d5f9b2c2a3f84b1c8e4f11","quantity":1}'
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Item added to cart successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439021",
    "studentId": "507f1f77bcf86cd799439001",
    "items": [
      {
        "_id": "507f1f77bcf86cd799439022",
        "bookId": "507f1f77bcf86cd799439011",
        "quantity": 1,
        "title": "Advanced Mathematics",
        "sellingPrice": 399,
        "subtotal": 399
      }
    ],
    "totalAmount": 399,
    "status": "Active"
  }
}
```

---

### 4. Add Sell Book to Cart (Trade-In or Exchange)
**Endpoint:** `POST /api/users/cart/sell`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Add a book for selling/trading to cart. Supports both:
- **Regular trade-in books**: Books from the platform's catalog with buyback enabled
- **Exchange books**: Student-created exchange listings with exchangeEnabled=true

The system automatically detects the book source:
- First tries to find the book in StudentBook collection (exchange listings)
- If not found, looks in the Book collection (trade-in books)

**Request Body:**
```json
{
  "bookId": "507f1f77bcf86cd799439011",
  "quantity": 1
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Book added for trade-in",
  "data": {
    "studentId": "507f1f77bcf86cd799439001",
    "totalItems": 2,
    "totalBuyItems": 1,
    "totalSellItems": 1,
    "buySubtotal": 399,
    "tradeInCredit": 0,
    "exchangeCredit": 150,
    "sellCredit": 150,
    "payableAmount": 399,
    "items": [
      {
        "itemType": "buy",
        "bookId": "507f1f77bcf86cd799439010",
        "book": {
          "_id": "507f1f77bcf86cd799439010",
          "title": "Advanced Mathematics",
          "author": "John Smith",
          "originalPrice": 599,
          "sellingPrice": 399,
          "buybackPercentage": 40,
          "stock": 50
        },
        "quantity": 1,
        "unitPrice": 399,
        "lineTotal": 399
      },
      {
        "itemType": "sell",
        "creditType": "exchange",
        "bookId": "507f1f77bcf86cd799439011",
        "book": {
          "_id": "507f1f77bcf86cd799439011",
          "title": "Data Structures",
          "author": "Alice Johnson",
          "originalPrice": 450,
          "estimatedEarningPrice": 150
        },
        "quantity": 1,
        "unitPrice": 150,
        "lineTotal": 150
      }
    ],
    "buyItems": [...],
    "sellItems": [...],
    "tradeInItems": [],
    "exchangeItems": [...]
  }
}
```

**Error Response - Exchange Not Enabled (400):**
```json
{
  "success": false,
  "message": "This book is not enabled for exchange"
}
```

**Error Response - Trade-In Not Enabled (400):**
```json
{
  "success": false,
  "message": "This book is not enabled for trade-in"
}
```

**Error Response - Book Not Found (404):**
```json
{
  "success": false,
  "message": "Exchange or trade-in book not found"
}
```

---

### 5. Get My Cart
**Endpoint:** `GET /api/users/cart`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Retrieve the current student's shopping cart with all items (buy + sell/trade-in/exchange items).

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "studentId": "507f1f77bcf86cd799439001",
    "totalItems": 2,
    "totalBuyItems": 1,
    "totalSellItems": 1,
    "buySubtotal": 399,
    "tradeInCredit": 0,
    "exchangeCredit": 150,
    "sellCredit": 150,
    "payableAmount": 399,
    "items": [
      {
        "itemType": "buy",
        "bookId": "507f1f77bcf86cd799439010",
        "bookSource": "book",
        "book": {
          "_id": "507f1f77bcf86cd799439010",
          "title": "Advanced Mathematics",
          "author": "John Smith",
          "originalPrice": 599,
          "sellingPrice": 399,
          "buybackPercentage": 40,
          "tradeInEnabled": true,
          "stock": 50,
          "status": "Active"
        },
        "quantity": 1,
        "unitPrice": 399,
        "lineTotal": 399,
        "stock": 50,
        "buybackPercentage": 40
      },
      {
        "itemType": "sell",
        "creditType": "exchange",
        "bookId": "507f1f77bcf86cd799439011",
        "bookSource": "student-book",
        "book": {
          "_id": "507f1f77bcf86cd799439011",
          "title": "Data Structures",
          "author": "Alice Johnson",
          "originalPrice": 450,
          "estimatedEarningPrice": 150,
          "exchangeEnabled": true,
          "quantity": 5
        },
        "quantity": 1,
        "unitPrice": 150,
        "lineTotal": 150
      }
    ],
    "buyItems": [...],
    "sellItems": [...]
  }
}
```

**Fields in Cart Item:**
- `itemType`: "buy" | "sell"
- `bookSource`: "book" (regular catalog) | "student-book" (exchange listing)
- `book`: The book details (populated from Book or StudentBook model)
- `quantity`: Number of units in cart
- `unitPrice`: Price per unit (calculated from priceSnapshot)
- `lineTotal`: quantity × unitPrice

---

### 6. Update Cart Item Quantity (Buy)
**Endpoint:** `PUT /api/users/cart/:bookId`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Update quantity of a book in buy cart.

**URL Parameters:**
```
bookId: <book_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "quantity": 2
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Cart item updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439022",
    "quantity": 2,
    "subtotal": 798
  }
}
```

---

### 7. Update Cart Item Quantity (Sell)
**Endpoint:** `PUT /api/users/cart/sell/:bookId`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Update quantity of a book in sell cart.

**URL Parameters:**
```
bookId: <book_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "quantity": 2
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Sell cart item updated successfully",
  "data": {
    "quantity": 2
  }
}
```

---

### 8. Remove Item from Buy Cart
**Endpoint:** `DELETE /api/users/cart/:bookId`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Remove a book from the shopping cart.

**URL Parameters:**
```
bookId: <book_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Item removed from cart successfully",
  "data": {
    "totalAmount": 0,
    "totalItems": 0
  }
}
```

---

### 9. Remove Item from Sell Cart
**Endpoint:** `DELETE /api/users/cart/sell/:bookId`

**Authentication:** Required (JWT Token)
**Role:** student


**Description:** Remove a book from the sell cart. If the item is a StudentBook exchange listing, it will be permanently deleted from the StudentBook collection.
**URL Parameters:**
```
bookId: <book_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Item removed from sell cart successfully"
}
```

---

### 10. Checkout Cart
**Endpoint:** `POST /api/users/cart/checkout`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Proceed to checkout and create trade order from cart items. Processes both buy items and sell/trade-in items, including student exchange listings.

**Key Features:**
- **Mixed purchases**: Combine buying new books with trading in/exchanging books
- **Bundle purchases**: Buy bundle items in the cart and automatically deduct stock from every book inside the bundle
- **Automatic deduction**: Trade-in stock decreases; student-book quantity decreases after checkout
- **Exchange settlement**: Exchange credit is stored on the order and reviewed by admin separately, but it does not reduce payable amount
- **Address snapshot**: Selected address is saved in the order for shipping/reference
- **Shipping charge**: Added to payable amount; stored in order record

**Request Body:**
```json
{
  "addressId": "507f1f77bcf86cd799439099",
  "shippingCharge": 40,
  "notes": "Please deliver carefully"
}
```

**Or use inline address instead of addressId:**
```json
{
  "shippingAddress": {
    "fullName": "John Doe",
    "phone": "9876543210",
    "addressLine1": "123, Main Street",
    "addressLine2": "Near Central Park",
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India",
    "pincode": "400001"
  },
  "shippingCharge": 40,
  "notes": "Please deliver carefully"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Checkout completed successfully",
  "data": {
    "orderId": "TRD-2026-0001",
    "tradeOrderId": "TRD-2026-0001",
    "studentId": "507f1f77bcf86cd799439001",
    "buySubtotal": 399,
    "tradeInCredit": 0,
    "exchangeCredit": 150,
    "sellCredit": 150,
    "payableAmount": 439,
    "totalAmount": 439,
    "shippingCharge": 40,
    "addressId": "507f1f77bcf86cd799439099",
    "shippingAddress": {
      "fullName": "John Doe",
      "phone": "9876543210",
      "addressLine1": "123, Main Street",
      "addressLine2": "Near Central Park",
      "city": "Mumbai",
      "state": "Maharashtra",
      "country": "India",
      "pincode": "400001"
    },
    "buyItems": [
      {
        "bookId": "507f1f77bcf86cd799439011",
        "title": "Advanced Mathematics",
        "quantity": 1,
        "unitPrice": 399,
        "lineTotal": 399,
        "itemType": "buy"
      },
      {
        "bookId": "607f1f77bcf86cd799439055",
        "bundleId": "607f1f77bcf86cd799439055",
        "title": "Computer Science Semester Bundle",
        "quantity": 1,
        "unitPrice": 1499,
        "lineTotal": 1499,
        "itemType": "buy",
        "bookSource": "bundle",
        "bundleBooks": [
          {
            "bookId": "507f1f77bcf86cd799439011",
            "title": "Data Structures",
            "author": "Alice Johnson",
            "sellingPrice": 599,
            "stock": 50
          }
        ]
      }
    ],
    "sellItems": [
      {
        "bookId": "507f1f77bcf86cd799439012",
        "title": "Data Structures",
        "quantity": 1,
        "unitPrice": 150,
        "lineTotal": 150,
        "itemType": "sell",
        "bookSource": "student-book",
        "creditType": "exchange",
        "buybackPercentage": 0
      }
    ],
    "exchangeStatus": "pending_review",
    "createdAt": "2024-05-08T10:30:00Z"
  }
}
```

**Error Response - Empty Cart (400):**
```json
{
  "success": false,
  "message": "Cart is empty"
}
```

**Error Response - No Buy Items (400):**
```json
{
  "success": false,
  "message": "Add at least one new book to buy before checkout"
}
```

**Error Response - Student Book Not Found (404):**
```json
{
  "success": false,
  "message": "Exchange book not found: Data Structures"
}
```

**Post-Checkout Behavior:**
- **Buy items**: Reduces Book.stock by quantity
- **Bundle buy items**: Reduces the stock of every Book included in the bundle by the bundle quantity
- **Trade-in items**: Increase Book.stock by quantity and reduce the payable amount
- **Exchange items**: Reduce StudentBook.quantity by quantity, keep exchange credit in the order, and mark it for admin review without reducing the payable amount
- **Cart**: Cleared after successful checkout

---

### Addresses (Saved Addresses)

Manage user-saved shipping addresses. These can be selected at checkout via `addressId`.

#### 1. Create Address
**Endpoint:** `POST /api/users/addresses`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Request Body:**
```json
{
  "label": "Home",
  "fullName": "John Doe",
  "phone": "9876543210",
  "addressLine1": "123, Main Street",
  "addressLine2": "Near Central Park",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "pincode": "400001",
  "isDefault": true
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Address created",
  "data": {
    "_id": "507f1f77bcf86cd799439099",
    "studentId": "507f1f77bcf86cd799439001",
    "label": "Home",
    "fullName": "John Doe",
    "phone": "9876543210",
    "addressLine1": "123, Main Street",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "isDefault": true,
    "createdAt": "2024-05-08T10:30:00Z"
  }
}
```

#### 2. Get My Addresses
**Endpoint:** `GET /api/users/addresses`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439099",
      "label": "Home",
      "fullName": "John Doe",
      "phone": "9876543210",
      "addressLine1": "123, Main Street",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001",
      "isDefault": true
    }
  ]
}
```

#### 3. Get Address By ID
**Endpoint:** `GET /api/users/addresses/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Success Response (200):** returns single address object (same shape as creation response)

#### 4. Update Address
**Endpoint:** `PUT /api/users/addresses/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Request Body:** same as create; `isDefault` will mark this address as default and unset others.

#### 5. Delete Address
**Endpoint:** `DELETE /api/users/addresses/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Success Response (200):** `{ "success": true, "message": "Address deleted" }`

#### 6. Set Default Address
**Endpoint:** `PATCH /api/users/addresses/:id/default`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Success Response (200):** returns updated address marked as default


### 11. Clear Cart
**Endpoint:** `DELETE /api/users/cart`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Empty the entire shopping cart.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Cart cleared successfully",
  "data": {
    "totalAmount": 0,
    "totalItems": 0
  }
}
```

---

## Student Books (Sell/Trade) APIs

### 1. Create Student Book (List for Sale/Exchange)
**Endpoint:** `POST /api/student-books`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Create a new listing for a used book to sell or exchange. If `exchangeEnabled` is set to true, the book is automatically added to the student's sell cart for checkout.

**Headers:**
```
Content-Type: multipart/form-data
```

**Request Body:**
```json
{
  "title": "Advanced Mathematics",
  "author": "John Smith",
  "universityId": "507f1f77bcf86cd799439500",
  "collegeId": "507f1f77bcf86cd799439501",
  "branchId": "507f1f77bcf86cd799439502",
  "semester": 5,
  "isbn": "978-3-16-148410-0",
  "edition": "2nd",
  "estimatedEarningPrice": 180,
  "quantity": 1,
  "description": "Book in good condition, minimal markings",
  "userBookStatus": "sell",
  "exchangeEnabled": true,
  "images": <file1>, <file2>, <file3>, <file4>
}
```

**Request Body Fields:**
- `title` (string, required): Book title
- `author` (string, required): Book author
- `universityId`, `collegeId`, `branchId`, `semester` (optional): Academic context for targeted listings
- `isbn`, `edition`, `language` (optional): Book metadata
- `estimatedEarningPrice` (number, optional): Expected price you'll earn from exchange
- `quantity` (number, required): Number of copies available
- `description` (string, optional): Book condition and notes
- `userBookStatus` (string, optional): "sell" | "not_sell" | "exchange" (default: "sell")
- `exchangeEnabled` (boolean, optional): If true, book is listed for exchange and auto-added to sell cart
- `images` (files, optional): Up to 4 book cover images

**Success Response (201) - Without Exchange:**
```json
{
  "success": true,
  "message": "Student book created successfully",
  "data": {
    "book": {
      "_id": "507f1f77bcf86cd799439041",
      "userId": "507f1f77bcf86cd799439001",
      "title": "Advanced Mathematics",
      "author": "John Smith",
      "universityId": "507f1f77bcf86cd799439500",
      "collegeId": "507f1f77bcf86cd799439501",
      "branchId": "507f1f77bcf86cd799439502",
      "semester": 5,
      "isbn": "978-3-16-148410-0",
      "edition": "2nd",
      "estimatedEarningPrice": 180,
      "quantity": 1,
      "description": "Book in good condition, minimal markings",
      "userBookStatus": "sell",
      "exchangeEnabled": false,
      "images": ["image_url_1", "image_url_2"],
      "adminStatus": "pending",
      "saleStatus": "available",
      "createdAt": "2024-05-08T10:30:00Z"
    }
  }
}
```

**Success Response (201) - With Exchange (Auto-Added to Cart):**
```json
{
  "success": true,
  "message": "Student book created and added to sell cart successfully",
  "data": {
    "book": {
      "_id": "507f1f77bcf86cd799439041",
      "userId": "507f1f77bcf86cd799439001",
      "title": "Advanced Mathematics",
      "author": "John Smith",
      "universityId": "507f1f77bcf86cd799439500",
      "collegeId": "507f1f77bcf86cd799439501",
      "branchId": "507f1f77bcf86cd799439502",
      "semester": 5,
      "estimatedEarningPrice": 180,
      "quantity": 1,
      "description": "Book in good condition, minimal markings",
      "userBookStatus": "sell",
      "exchangeEnabled": true,
      "images": ["image_url_1", "image_url_2"],
      "adminStatus": "pending",
      "saleStatus": "available",
      "createdAt": "2024-05-08T10:30:00Z"
    },
    "cartUpdate": {
      "message": "Exchange book automatically added to sell cart",
      "quantity": 1,
      "cartId": "507f1f77bcf86cd799439050"
    }
  }
}
```

**Auto-Cart Feature:**
When `exchangeEnabled: true`:
- Book is automatically added to sell cart with all available quantity
- Price snapshot uses `estimatedEarningPrice`
- Next step: proceed to `/api/users/cart/checkout` to complete the exchange
- No manual cart add needed

**Error Response - Invalid Data (400):**
```json
{
  "success": false,
  "message": "Validation error message"
}
```

---

### 1A. Create Student Book Bundle (Bulk Sell/Exchange)
**Endpoint:** `POST /api/student-books/bundle`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Create multiple student book listings in one request (bundle flow). This is useful when a student wants to list a complete set/semester bundle instead of creating books one by one.

**Headers:**
```
Content-Type: multipart/form-data
```

**Request Body:**
- `books`: JSON array (as string in multipart)
- `images`: multiple files (shared pool for all books)
- `bundleTitle`: optional string to name the bundle

Each book item must include `imageIndexes` that points to the uploaded `images` array indexes.

**Example books JSON field:**
```json
[
  {
    "title": "Data Structures",
    "author": "Mark Allen",
    "quantity": 1,
    "estimatedEarningPrice": 150,
    "exchangeEnabled": true,
    "universityId": "507f1f77bcf86cd799439500",
    "collegeId": "507f1f77bcf86cd799439501",
    "branchId": "507f1f77bcf86cd799439502",
    "semester": 3,
    "imageIndexes": [0, 1]
  },
  {
    "title": "Operating Systems",
    "author": "Galvin",
    "quantity": 2,
    "estimatedEarningPrice": 200,
    "exchangeEnabled": false,
    "imageIndexes": [2]
  }
]
```

**Bundle Rules:**
- `books` must be a non-empty array
- Each book requires: `title`, `author`, `quantity`, `imageIndexes`
- `imageIndexes` must reference valid uploaded image positions
- Max 4 images per book
- If `exchangeEnabled=true`, that book is auto-added to sell cart
- Books are still stored individually in StudentBook collection (same as single-book flow)
- Created bundle stores all created book IDs in one array for grouped retrieval

**Success Response (201):**
```json
{
  "success": true,
  "message": "Student book bundle created successfully",
  "data": {
    "bundleId": "507f1f77bcf86cd799439070",
    "bundleTitle": "Semester 3 Bundle",
    "bookIds": [
      "507f1f77bcf86cd799439061",
      "507f1f77bcf86cd799439062"
    ],
    "totalCreated": 2,
    "summary": {
      "totalBooks": 2,
      "totalQuantity": 3,
      "totalOriginalPrice": 650,
      "totalEstimatedEarningPrice": 350,
      "exchangeEnabledBooks": 1,
      "averageEstimatedEarningPrice": 116.67
    },
    "books": [
      {
        "_id": "507f1f77bcf86cd799439061",
        "userId": "507f1f77bcf86cd799439001",
        "title": "Data Structures",
        "author": "Mark Allen",
        "universityId": "507f1f77bcf86cd799439500",
        "collegeId": "507f1f77bcf86cd799439501",
        "branchId": "507f1f77bcf86cd799439502",
        "semester": 3,
        "publisherName": "Pearson",
        "isbn": "978-0-201-61622-4",
        "bookType": "Old Book",
        "language": "English",
        "edition": "2nd Edition",
        "originalPrice": 450,
        "estimatedEarningPrice": 150,
        "quantity": 1,
        "description": "Comprehensive guide to data structures",
        "images": [
          "https://ik.imagekit.io/.../studentBooks/data-structures-1.jpg",
          "https://ik.imagekit.io/.../studentBooks/data-structures-2.jpg"
        ],
        "academicDistribution": [
          {
            "branchId": "507f1f77bcf86cd799439502",
            "branchName": "Computer Science",
            "semesters": [3, 4]
          }
        ],
        "userBookStatus": "Good",
        "exchangeEnabled": true,
        "adminStatus": "pending",
        "adminPricePercentage": null,
        "adminSuggestedPrice": null,
        "adminDescription": "",
        "rejectionReason": "",
        "saleStatus": "available",
        "totalPrice": 150,
        "createdAt": "2024-01-20T10:30:00Z",
        "updatedAt": "2024-01-20T10:30:00Z"
      },
      {
        "_id": "507f1f77bcf86cd799439062",
        "userId": "507f1f77bcf86cd799439001",
        "title": "Operating Systems",
        "author": "Galvin",
        "universityId": "507f1f77bcf86cd799439500",
        "collegeId": "507f1f77bcf86cd799439501",
        "branchId": "507f1f77bcf86cd799439502",
        "semester": 3,
        "publisherName": "Wiley",
        "isbn": "978-0-470-12872-5",
        "bookType": "Old Book",
        "language": "English",
        "edition": "9th Edition",
        "originalPrice": 200,
        "estimatedEarningPrice": 200,
        "quantity": 2,
        "description": "Fundamentals of operating systems concepts",
        "images": [
          "https://ik.imagekit.io/.../studentBooks/os-1.jpg"
        ],
        "academicDistribution": [
          {
            "branchId": "507f1f77bcf86cd799439502",
            "branchName": "Computer Science",
            "semesters": [4, 5]
          }
        ],
        "userBookStatus": "Good",
        "exchangeEnabled": false,
        "adminStatus": "pending",
        "adminPricePercentage": null,
        "adminSuggestedPrice": null,
        "adminDescription": "",
        "rejectionReason": "",
        "saleStatus": "available",
        "totalPrice": 400,
        "createdAt": "2024-01-20T10:30:00Z",
        "updatedAt": "2024-01-20T10:30:00Z"
      }
    ],
    "cartUpdate": {
      "message": "Exchange-enabled books automatically added to sell cart",
      "addedItems": 1,
      "cartId": "507f1f77bcf86cd799439050"
    }
  }
}
```

**Error Response - Invalid Bundle Payload (400):**
```json
{
  "success": false,
  "message": "imageIndexes is required for books[0]"
}
```

---

### 2. Get My Student Books
**Endpoint:** `GET /api/student-books/my-books`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Retrieve all books listed by the current student.

If books were created via bundle flow, those books are removed from the flat `data` list and returned only inside `bundleList`, where each bundle shows all books in one grouped list.

**Query Parameters:**
```
page: <number> (optional)
limit: <number> (optional)
status: <string> (optional, values: Active, Sold, Pending)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439041",
      "userId": "507f1f77bcf86cd799439001",
      "title": "Advanced Mathematics",
      "author": "John Smith",
      "universityId": "507f1f77bcf86cd799439500",
      "collegeId": "507f1f77bcf86cd799439501",
      "branchId": "507f1f77bcf86cd799439502",
      "semester": 5,
      "publisherName": "Oxford University Press",
      "isbn": "978-0-19-875123-4",
      "bookType": "Old Book",
      "language": "English",
      "edition": "2nd Edition",
      "originalPrice": 450,
      "estimatedEarningPrice": 180,
      "quantity": 1,
      "description": "Comprehensive mathematics guide",
      "images": ["https://ik.imagekit.io/.../studentBooks/img1.jpg"],
      "userBookStatus": "sell",
      "exchangeEnabled": false,
      "adminStatus": "pending",
      "adminPricePercentage": null,
      "adminSuggestedPrice": null,
      "adminDescription": "",
      "rejectionReason": "",
      "saleStatus": "available",
      "academicDistribution": [
        {
          "branchId": "507f1f77bcf86cd799439502",
          "branchName": "Computer Science",
          "semesters": [5]
        }
      ],
      "createdAt": "2024-05-08T10:30:00Z",
      "updatedAt": "2024-05-08T10:30:00Z"
    }
  ],
  "bundleList": [
    {
      "_id": "507f1f77bcf86cd799439070",
      "title": "Semester 3 Bundle",
      "totalBooks": 2,
      "bookIds": [
        "507f1f77bcf86cd799439061",
        "507f1f77bcf86cd799439062"
      ],
      "books": [
        {
          "_id": "507f1f77bcf86cd799439061",
          "userId": "507f1f77bcf86cd799439001",
          "title": "Data Structures",
          "author": "Mark Allen",
          "universityId": "507f1f77bcf86cd799439500",
          "collegeId": "507f1f77bcf86cd799439501",
          "branchId": "507f1f77bcf86cd799439502",
          "semester": 3,
          "publisherName": "Pearson",
          "isbn": "978-0-201-61622-4",
          "bookType": "Old Book",
          "language": "English",
          "edition": "2nd Edition",
          "originalPrice": 450,
          "estimatedEarningPrice": 150,
          "quantity": 1,
          "description": "Comprehensive guide to data structures",
          "images": ["https://ik.imagekit.io/.../studentBooks/img1.jpg"],
          "userBookStatus": "sell",
          "exchangeEnabled": true,
          "adminStatus": "pending",
          "saleStatus": "available",
          "createdAt": "2024-05-08T10:30:00Z",
          "updatedAt": "2024-05-08T10:30:00Z"
        },
        {
          "_id": "507f1f77bcf86cd799439062",
          "userId": "507f1f77bcf86cd799439001",
          "title": "Operating Systems",
          "author": "Galvin",
          "universityId": "507f1f77bcf86cd799439500",
          "collegeId": "507f1f77bcf86cd799439501",
          "branchId": "507f1f77bcf86cd799439502",
          "semester": 3,
          "publisherName": "Wiley",
          "isbn": "978-0-470-12872-5",
          "bookType": "Old Book",
          "language": "English",
          "edition": "9th Edition",
          "originalPrice": 200,
          "estimatedEarningPrice": 200,
          "quantity": 2,
          "description": "Fundamentals of operating systems concepts",
          "images": ["https://ik.imagekit.io/.../studentBooks/img2.jpg"],
          "userBookStatus": "sell",
          "exchangeEnabled": false,
          "adminStatus": "pending",
          "saleStatus": "available",
          "createdAt": "2024-05-08T10:30:00Z",
          "updatedAt": "2024-05-08T10:30:00Z"
        }
      ],
      "createdAt": "2024-05-08T10:30:00Z",
      "updatedAt": "2024-05-08T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  },
  "meta": {
    "totalBooks": 1,
    "totalBundles": 1,
    "pendingBooks": 1,
    "acceptedBooks": 0,
    "rejectedBooks": 0
  }
}
```

---

### 2A. Get All Student Book Bundles
**Endpoint:** `GET /api/student-books/bundles`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Fetch all bundle records created by the student. Each bundle includes all books inside it plus pricing summary fields.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book bundles fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439070",
      "title": "Semester 3 Bundle",
      "bookIds": ["507f1f77bcf86cd799439061", "507f1f77bcf86cd799439062"],
      "books": [
        {
          "_id": "507f1f77bcf86cd799439061",
          "title": "Data Structures",
          "author": "Mark Allen",
          "quantity": 1,
          "estimatedEarningPrice": 150,
          "totalPrice": 150,
          "images": ["https://ik.imagekit.io/.../studentBooks/img1.jpg"]
        }
      ],
      "summary": {
        "totalBooks": 2,
        "totalQuantity": 3,
        "totalOriginalPrice": 1400,
        "totalEstimatedEarningPrice": 350,
        "exchangeEnabledBooks": 1,
        "averageEstimatedEarningPrice": 116.67
      },
      "createdAt": "2024-05-08T10:30:00Z"
    }
  ],
  "meta": {
    "totalBundles": 1,
    "totalBooks": 2,
    "totalQuantity": 3,
    "totalEstimatedEarningPrice": 350
  }
}
```

---

### 2B. Get Student Book Bundle By ID
**Endpoint:** `GET /api/student-books/bundles/:id`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Fetch a single bundle with all books and calculated summary fields.

**URL Parameters:**
```
id: <bundle_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book bundle fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439070",
    "title": "Semester 3 Bundle",
    "bookIds": ["507f1f77bcf86cd799439061", "507f1f77bcf86cd799439062"],
    "books": [
      {
        "_id": "507f1f77bcf86cd799439061",
        "title": "Data Structures",
        "author": "Mark Allen",
        "quantity": 1,
        "estimatedEarningPrice": 150,
        "totalPrice": 150,
        "images": ["https://ik.imagekit.io/.../studentBooks/img1.jpg"]
      },
      {
        "_id": "507f1f77bcf86cd799439062",
        "title": "Operating Systems",
        "author": "Galvin",
        "quantity": 2,
        "estimatedEarningPrice": 200,
        "totalPrice": 400,
        "images": ["https://ik.imagekit.io/.../studentBooks/img2.jpg"]
      }
    ],
    "summary": {
      "totalBooks": 2,
      "totalQuantity": 3,
      "totalOriginalPrice": 1400,
      "totalEstimatedEarningPrice": 350,
      "exchangeEnabledBooks": 1,
      "averageEstimatedEarningPrice": 116.67
    }
  }
}
```

---

### 2C. Change Student Book Bundle Status
**Endpoint:** `PATCH /api/student-books/bundles/:id/status`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Change bundle listing status for the logged-in student.

**URL Parameters:**
```
id: <bundle_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "userBookStatus": "sell"
}
```

**Valid Status Values:**
- `sell`
- `not_sell`
- `exchange`

**Rule:**
- Bundle status can be changed only when `adminStatus` is `pending`.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book bundle status updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439070",
    "title": "Semester 3 Bundle",
    "userBookStatus": "sell",
    "adminStatus": "pending",
    "adminPricePercentage": null,
    "adminSuggestedPrice": null,
    "adminDescription": "",
    "rejectionReason": "",
    "bookIds": ["507f1f77bcf86cd799439061", "507f1f77bcf86cd799439062"],
    "books": [],
    "summary": {
      "totalBooks": 2,
      "totalQuantity": 3,
      "totalOriginalPrice": 1400,
      "totalEstimatedEarningPrice": 350,
      "exchangeEnabledBooks": 1,
      "averageEstimatedEarningPrice": 116.67
    }
  }
}
```

---

### 3. Get My Student Book By ID
**Endpoint:** `GET /api/student-books/my-books/:id`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Retrieve details of a specific student book listing.

**URL Parameters:**
```
id: <student_book_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439041",
    "studentId": "507f1f77bcf86cd799439001",
    "title": "Advanced Mathematics",
    "author": "John Smith",
    "universityId": "507f1f77bcf86cd799439500",
    "collegeId": "507f1f77bcf86cd799439501",
    "branchId": "507f1f77bcf86cd799439502",
    "semester": 5,
    "isbn": "978-3-16-148410-0",
    "edition": "2nd",
    "condition": "Good",
    "askingPrice": 250,
    "estimatedEarningPrice": 180,
    "quantity": 1,
    "description": "Book in good condition, minimal markings",
    "userBookStatus": "sell",
    "exchangeEnabled": false,
    "images": ["image_url_1", "image_url_2"],
    "status": "Active",
    "views": 45,
    "createdAt": "2024-05-08T10:30:00Z"
  }
}
```

---

### 4. Update My Student Book
**Endpoint:** `PUT /api/student-books/:id`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Update details of a student book listing.

**Headers:**
```
Content-Type: multipart/form-data
```

**URL Parameters:**
```
id: <student_book_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "title": "Advanced Mathematics",
  "author": "John Smith",
  "edition": "2nd",
  "condition": "Like New",
  "askingPrice": 280,
  "description": "Updated description",
  "images": <file1>, <file2>
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439041",
    "title": "Advanced Mathematics",
    "condition": "Like New",
    "askingPrice": 280,
    "description": "Updated description",
    "updatedAt": "2024-05-08T11:00:00Z"
  }
}
```

---

### 5. Change Student Book Status
**Endpoint:** `PATCH /api/student-books/:id/status`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Change the status of a student book listing (Active, Sold, Pending).

**URL Parameters:**
```
id: <student_book_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "status": "sell"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Book status changed successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439041",
    "status": "Sold",
    "updatedAt": "2024-05-08T11:30:00Z"
  }
}
```

**Valid Status Values:**
- `Active` - Book is available for sale
- `Sold` - Book has been sold
- `Pending` - Sale is pending

---

### 6. Delete My Student Book
**Endpoint:** `DELETE /api/student-books/:id`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Delete a student book listing.

**URL Parameters:**
```
id: <student_book_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book deleted successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439041"
  }
}
```

---

### 7. Admin Student Book Bundle Review APIs

These endpoints are for admin moderation of student-created bundles.

#### 7A. Get All Student Book Bundles (Admin)
**Endpoint:** `GET /api/admin-student-books/bundles`

**Authentication:** Required (JWT Token)
**Role:** admin

**Query Parameters:**
```
search: <string> (optional)
adminStatus: <string> (optional, pending | accepted | rejected)
userBookStatus: <string> (optional, sell | not_sell | exchange)
page: <number> (optional)
limit: <number> (optional)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439070",
      "userId": "507f1f77bcf86cd799439001",
      "userName": "John Doe",
      "title": "Semester 3 Bundle",
      "userBookStatus": "sell",
      "adminStatus": "pending",
      "books": [],
      "summary": {
        "totalBooks": 2,
        "totalQuantity": 3
      }
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  },
  "meta": {
    "totalBundles": 1,
    "pendingBundles": 1,
    "acceptedBundles": 0,
    "rejectedBundles": 0
  }
}
```

#### 7A.1 Create Admin Book Bundle
**Endpoint:** `POST /api/admin-student-books/bundles`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Create an admin-managed bundle by selecting existing marketplace books. The bundle stores the selected `bookIds` and is kept separate from student-created bundles.

**Headers:**
```
Content-Type: multipart/form-data
```

**Request Body:**
```json
{
  "title": "Computer Science Semester Pack",
  "bookIds": "[\"507f1f77bcf86cd799439061\", \"507f1f77bcf86cd799439062\"]",
  "academicDistribution": "[ { \"branchId\": \"<branchId>\", \"semesters\": [1,2] } ]",
  "bundleOriginalPrice": 1000,
  "bundleSellingPrice": 700,
  "bundleImage": <file>
}
```

**Rules:**
- `bookIds` is required and must contain at least one valid MongoDB ObjectId.
- All referenced books must exist in the `Book` collection and must not already belong to another bundle.
- `title` is optional.
- Admin-created bundles are stored with `bundleType: "admin"`.
- `bundleImage` is required and must be uploaded as a file.
- `bundleOriginalPrice` and `bundleSellingPrice` are optional. If omitted, they are calculated from the selected books' original and selling prices.
 - `academicDistribution` is optional. When provided it must be an array (or JSON string) of objects with `universityId`, `collegeId`, `departmentId`, `branchId` and optional `semesters` array. Only the IDs are stored on the bundle; branch IDs must be valid and semesters must be positive numbers not exceeding the branch duration.
 - Note: All academic ID fields supplied in the request (for example, `universityId`, `collegeId`, `departmentId`, `branchId`, and `semesters`) are stored in the database as IDs only; academic names are not stored on the bundle.

**Success Response (201):**
```json
{
  "success": true,
  "message": "Admin book bundle created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439070",
    "bundleType": "admin",
    "createdByAdminId": "507f1f77bcf86cd799439900",
    "createdByAdminName": "Admin User",
    "bundleImage": "https://ik.imagekit.io/.../studentBookBundles/computer-science-semester-pack.jpg",
    "bundleOriginalPrice": 1000,
    "bundleSellingPrice": 700,
    "title": "Computer Science Semester Pack",
    "userBookStatus": "sell",
    "adminStatus": "accepted",
    "bookIds": [
      "507f1f77bcf86cd799439061",
      "507f1f77bcf86cd799439062"
    ],
    "books": [
      {
        "_id": "507f1f77bcf86cd799439061",
        "title": "Data Structures",
        "author": "Mark Allen",
        "originalPrice": 450,
        "sellingPrice": 350,
        "quantity": 1,
        "estimatedEarningPrice": 350,
        "totalPrice": 350,
        "images": ["https://ik.imagekit.io/.../studentBooks/img1.jpg"]
      }
    ],
    "summary": {
      "totalBooks": 2,
      "totalQuantity": 3,
      "totalOriginalPrice": 1400,
      "totalEstimatedEarningPrice": 700,
      "exchangeEnabledBooks": 1,
      "averageEstimatedEarningPrice": 233.33,
      "totalSellingPrice": 700,
      "averageSellingPrice": 233.33
    }
  }
}
```

#### 7B. Get Student Book Bundle By ID (Admin)
**Endpoint:** `GET /api/admin-student-books/bundles/:id`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Fetch one bundle with full nested book details and bundle review fields.

#### 7C. Review Student Book Bundle (Admin)
**Endpoint:** `PATCH /api/admin-student-books/bundles/:id/review`

**Authentication:** Required (JWT Token)
**Role:** admin

**Request Body:**
```json
{
  "adminStatus": "accepted",
  "adminPricePercentage": 60,
  "adminSuggestedPrice": 1200,
  "adminDescription": "Bundle accepted",
  "rejectionReason": ""
}
```

**Rules:**
- `adminStatus` must be `accepted` or `rejected`
- `rejectionReason` is required when rejected
- On rejected, `adminPricePercentage` and `adminSuggestedPrice` are reset to `null`

**Success Response (200):**
```json
{
  "success": true,
  "message": "Student book bundle accepted successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439070",
    "adminStatus": "accepted",
    "adminPricePercentage": 60,
    "adminSuggestedPrice": 1200,
    "adminDescription": "Bundle accepted",
    "rejectionReason": ""
  }
}
```

---

### 7D. Common Student Book Inventory (Admin)
**Endpoint:** `GET /api/admin-student-books/items`

**Authentication:** Required (JWT Token)
**Role:** admin

**Query Parameters:**
```
itemType: <string> (optional, values: book | bundle | all, default: all)
search: <string> (optional)
adminStatus: <string> (optional)
userBookStatus: <string> (optional)
saleStatus: <string> (optional, applies to books)
page: <number> (optional)
limit: <number> (optional)
```

**Behavior:**
- `itemType=book` returns only standalone student books.
- Books that already belong to a bundle are excluded from the standalone book list.
- `itemType=bundle` returns only bundle records.
- `itemType=all` returns a combined list of standalone books and bundles, sorted by `createdAt`.

### 7E. Common Review Endpoint (Admin)
**Endpoint:** `PATCH /api/admin-student-books/items/:itemType/:id/review`

**Authentication:** Required (JWT Token)
**Role:** admin

**Path Parameters:**
```
itemType: book | bundle
id: <student_book_id | bundle_id> (MongoDB ObjectId)
```

**Behavior:**
- `itemType=book` uses the single-book review rules.
- `itemType=bundle` uses the bundle review rules.
- The request body is the same as the matching review endpoint.

  ### 7F. Admin Trade Order Management
  **Endpoint:** `GET /api/admin/orders`

  **Authentication:** Required (JWT Token)
  **Role:** admin

  **Query Parameters:**
  ```
  studentId: <student_id> (optional)
  status: <string> (optional, Pending | Completed | Cancelled)
  exchangeStatus: <string> (optional, not_required | pending_review | approved | rejected | paid)
  hasExchange: <boolean> (optional, true to show only orders with exchange credit)
  search: <string> (optional, matches tradeOrderId)
  page: <number> (optional)
  limit: <number> (optional)
  ```

  **Behavior:**
  - `studentId` filters orders for one student.
  - `exchangeStatus` filters exchange settlement state.
  - `hasExchange=true` returns only orders that include student-book exchange credit.
  - Pagination is applied with `page` and `limit`.

  **Success Response (200):**
  ```json
  {
    "success": true,
    "data": [
      {
        "_id": "507f1f77bcf86cd799439051",
        "tradeOrderId": "TRD-2026-0001",
        "studentId": "507f1f77bcf86cd799439001",
        "studentName": "John Doe",
        "buySubtotal": 399,
        "tradeInCredit": 100,
        "exchangeCredit": 150,
        "sellCredit": 250,
        "exchangeStatus": "pending_review",
        "payableAmount": 339,
        "shippingCharge": 40,
        "status": "Completed"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1
    }
  }
  ```

  **Endpoint:** `GET /api/admin/orders/:id`

  **Authentication:** Required (JWT Token)
  **Role:** admin

  **Endpoint:** `PATCH /api/admin/orders/:id/exchange-status`

  **Authentication:** Required (JWT Token)
  **Role:** admin

  **Request Body:**
  ```json
  {
    "exchangeStatus": "approved",
    "exchangeReviewNote": "Approved for manual bank transfer",
    "exchangeApprovedAmount": 150,
    "exchangePaymentReference": "BANK-REF-001"
  }
  ```

  **Rules:**
  - `exchangeStatus` must be `approved`, `rejected`, or `paid`
  - `approved` keeps the exchange amount pending for manual settlement
  - `paid` marks the exchange amount as transferred
  - `rejected` clears the payout fields

---

## Purchase APIs

### 1. Create Purchase
**Endpoint:** `POST /api/purchases`

**Authentication:** Required (JWT Token)
**Role:** student, user, admin

**Description:** Create a new purchase order.

**Request Body:**
```json
{
  "items": [
    {
      "bookId": "507f1f77bcf86cd799439011",
      "quantity": 1,
      "price": 399
    }
  ],
  "totalAmount": 399,
  "shippingAddress": "123, Main Street, Mumbai 400001",
  "paymentMethod": "Card",
  "paymentId": "pay_1234567890"
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Purchase created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439051",
    "studentId": "507f1f77bcf86cd799439001",
    "items": [
      {
        "bookId": "507f1f77bcf86cd799439011",
        "quantity": 1,
        "price": 399
      }
    ],
    "totalAmount": 399,
    "shippingAddress": "123, Main Street, Mumbai 400001",
    "paymentMethod": "Card",
    "status": "Confirmed",
    "createdAt": "2024-05-08T12:00:00Z"
  }
}
```

---

### 2. Update Purchase
**Endpoint:** `PUT /api/purchases/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user, admin

**Description:** Update an existing purchase order.

**URL Parameters:**
```
id: <purchase_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "status": "Shipped",
  "trackingNumber": "TRK123456789"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Purchase updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439051",
    "status": "Shipped",
    "trackingNumber": "TRK123456789",
    "updatedAt": "2024-05-08T13:00:00Z"
  }
}
```

---

### 3. Get Purchases
**Endpoint:** `GET /api/purchases`

**Authentication:** Required (JWT Token)
**Role:** student, user, admin

**Description:** Retrieve all purchases (filtered by current user if student/user).

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
status: <string> (optional, values: Pending, Confirmed, Shipped, Delivered, Cancelled)
sortBy: <string> (optional, values: createdAt, totalAmount, status)
sortOrder: <string> (optional, values: asc, desc)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Purchases fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439051",
      "studentId": "507f1f77bcf86cd799439001",
      "totalAmount": 399,
      "status": "Shipped",
      "createdAt": "2024-05-08T12:00:00Z",
      "updatedAt": "2024-05-08T13:00:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "totalRecords": 1
  }
}
```

---

### 4. Get Purchase By ID
**Endpoint:** `GET /api/purchases/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user, admin

**Description:** Retrieve details of a specific purchase order.

**URL Parameters:**
```
id: <purchase_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Purchase fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439051",
    "studentId": "507f1f77bcf86cd799439001",
    "items": [
      {
        "bookId": {
          "_id": "507f1f77bcf86cd799439011",
          "title": "Advanced Mathematics",
          "author": "John Smith"
        },
        "quantity": 1,
        "price": 399
      }
    ],
    "totalAmount": 399,
    "shippingAddress": "123, Main Street, Mumbai 400001",
    "paymentMethod": "Card",
    "status": "Shipped",
    "trackingNumber": "TRK123456789",
    "createdAt": "2024-05-08T12:00:00Z"
  }
}
```

---

### 5. Delete Purchase
**Endpoint:** `DELETE /api/purchases/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user, admin

**Description:** Delete/Cancel a purchase order.

**URL Parameters:**
```
id: <purchase_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Purchase deleted successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439051"
  }
}
```

---

## Payment Methods APIs

Students can store and manage their bank details and UPI IDs for receiving refunds and payments.

### Student Payment Methods APIs

#### 1. Add Bank Details
**Endpoint:** `POST /api/students/payment-methods/bank`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Add bank account details for payments and refunds.

**Request Body:**
```json
{
  "bankName": "State Bank of India",
  "accountHolderName": "John Doe",
  "accountNumber": "1234567890123456",
  "ifscCode": "SBIN0001234",
  "accountType": "savings",
  "panNumber": "ABCDE1234F",
  "notes": "Primary account"
}
```

**Validation Rules:**
- `bankName` - Required, minimum 3 characters
- `accountHolderName` - Required, minimum 3 characters
- `accountNumber` - Required, 9-18 digits
- `ifscCode` - Required, 11 alphanumeric characters (case-insensitive)
- `accountType` - Required, either "savings" or "current"
- `panNumber` - Optional, 10 characters in PAN format
- `notes` - Optional, up to 255 characters

**Success Response (201):**
```json
{
  "success": true,
  "message": "Bank details added successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "studentId": "507f1f77bcf86cd799439051",
    "bankName": "State Bank of India",
    "accountHolderName": "John Doe",
    "accountNumber": "****7890",
    "ifscCode": "SBIN0001234",
    "accountType": "savings",
    "bankVerified": false,
    "bankVerifiedAt": null,
    "upiId": "",
    "upiVerified": false,
    "preferredPaymentMethod": "none",
    "isActive": false,
    "panNumber": "AB****34F",
    "createdAt": "2026-05-13T10:00:00.000Z",
    "updatedAt": "2026-05-13T10:00:00.000Z"
  }
}
```

---

#### 2. Update Bank Details
**Endpoint:** `PUT /api/students/payment-methods/bank`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Update existing bank account details. All fields are optional.

**Request Body:**
```json
{
  "bankName": "HDFC Bank",
  "accountNumber": "9876543210987654",
  "ifscCode": "HDFC0001234",
  "notes": "Updated primary account"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Bank details updated successfully",
  "data": {...}
}
```

---

#### 3. Delete Bank Details
**Endpoint:** `DELETE /api/students/payment-methods/bank`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Remove bank account details. If bank was the preferred payment method, preference will be reset.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Bank details deleted successfully",
  "data": {...}
}
```

---

#### 4. Add UPI ID
**Endpoint:** `POST /api/students/payment-methods/upi`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Add UPI ID for digital payments.

**Request Body:**
```json
{
  "upiId": "johndoe@okhdfcbank"
}
```

**Validation Rules:**
- `upiId` - Required, valid UPI format (username@bankname)

**Success Response (201):**
```json
{
  "success": true,
  "message": "UPI ID added successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "studentId": "507f1f77bcf86cd799439051",
    "bankName": "State Bank of India",
    "accountHolderName": "John Doe",
    "upiId": "johndoe@okhdfcbank",
    "upiVerified": false,
    "upiVerifiedAt": null,
    "preferredPaymentMethod": "none",
    "isActive": false,
    "createdAt": "2026-05-13T10:00:00.000Z",
    "updatedAt": "2026-05-13T10:00:00.000Z"
  }
}
```

---

#### 5. Update UPI ID
**Endpoint:** `PUT /api/students/payment-methods/upi`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Update UPI ID.

**Request Body:**
```json
{
  "upiId": "johndoe@icici"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "UPI ID updated successfully",
  "data": {...}
}
```

---

#### 6. Delete UPI ID
**Endpoint:** `DELETE /api/students/payment-methods/upi`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Remove UPI ID. If UPI was the preferred payment method, preference will be reset.

**Success Response (200):**
```json
{
  "success": true,
  "message": "UPI deleted successfully",
  "data": {...}
}
```

---

#### 7. Get Payment Methods
**Endpoint:** `GET /api/students/payment-methods`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Retrieve all payment methods for the logged-in student.

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "studentId": "507f1f77bcf86cd799439051",
    "bankName": "State Bank of India",
    "accountHolderName": "John Doe",
    "accountNumber": "****7890",
    "ifscCode": "SBIN0001234",
    "accountType": "savings",
    "bankVerified": true,
    "bankVerifiedAt": "2026-05-12T10:00:00.000Z",
    "upiId": "johndoe@okhdfcbank",
    "upiVerified": true,
    "upiVerifiedAt": "2026-05-12T11:00:00.000Z",
    "preferredPaymentMethod": "bank",
    "isActive": true,
    "panNumber": "AB****34F",
    "documentType": "passbook",
    "notes": "Primary account",
    "createdAt": "2026-05-13T10:00:00.000Z",
    "updatedAt": "2026-05-13T10:00:00.000Z"
  }
}
```

---

#### 8. Set Preferred Payment Method
**Endpoint:** `PATCH /api/students/payment-methods/preference`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Set the preferred payment method for receiving refunds and payments.

**Request Body:**
```json
{
  "preferredPaymentMethod": "bank"
}
```

**Allowed Values:**
- `bank` - Use bank transfer for payments
- `upi` - Use UPI for payments
- `none` - No preference set

**Success Response (200):**
```json
{
  "success": true,
  "message": "Preferred payment method set successfully",
  "data": {
    "preferredPaymentMethod": "bank",
    "isActive": true,
    ...
  }
}
```

**Error Response (400):**
```json
{
  "success": false,
  "message": "Bank details not added yet"
}
```

---

### Admin Payment Verification APIs

#### 1. Get All Payment Methods
**Endpoint:** `GET /api/admin/payment-methods`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Get all student payment methods with filtering and pagination.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
verified: <string> (optional, values: true, false - filter by verification status)
search: <string> (optional, search by account holder name, UPI ID, or bank name)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "studentId": "507f1f77bcf86cd799439051",
      "bankName": "State Bank of India",
      "accountHolderName": "John Doe",
      "accountNumber": "****7890",
      "ifscCode": "SBIN0001234",
      "accountType": "savings",
      "bankVerified": true,
      "bankVerifiedAt": "2026-05-12T10:00:00.000Z",
      "upiId": "johndoe@okhdfcbank",
      "upiVerified": true,
      "upiVerifiedAt": "2026-05-12T11:00:00.000Z",
      "preferredPaymentMethod": "bank",
      "isActive": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 150,
    "totalPages": 15
  }
}
```

---

#### 2. Verify Bank Details
**Endpoint:** `PATCH /api/admin/payment-methods/:paymentMethodId/verify-bank`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Verify or unverify student's bank details.

**URL Parameters:**
```
paymentMethodId: <payment_method_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "verified": true
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Bank details verified successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "bankVerified": true,
    "bankVerifiedAt": "2026-05-13T10:00:00.000Z",
    ...
  }
}
```

---

#### 3. Verify UPI
**Endpoint:** `PATCH /api/admin/payment-methods/:paymentMethodId/verify-upi`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Verify or unverify student's UPI ID.

**URL Parameters:**
```
paymentMethodId: <payment_method_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "verified": true
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "UPI verified successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "upiVerified": true,
    "upiVerifiedAt": "2026-05-13T10:00:00.000Z",
    ...
  }
}
```

---

## Order Management & Shipping APIs

### Student Order APIs

#### 1. Get My Orders
**Endpoint:** `GET /api/users/trade-orders/my`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Description:** Fetch all orders placed by the logged-in student.

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "_id": "507f1f77bcf86cd799439051",
      "tradeOrderId": "TO-20260513-001",
      "studentId": "507f1f77bcf86cd799439011",
      "studentName": "John Doe",
      "studentEmail": "john@example.com",
      "studentPhone": "9876543210",
      "buyItems": [
        {
          "bookId": "507f1f77bcf86cd799439012",
          "title": "Data Structures",
          "quantity": 2,
          "unitPrice": 500,
          "lineTotal": 1000,
          "itemType": "buy"
        }
      ],
      "sellItems": [
        {
          "bookId": "507f1f77bcf86cd799439013",
          "title": "Old Book",
          "quantity": 1,
          "unitPrice": 200,
          "lineTotal": 200,
          "itemType": "sell",
          "creditType": "trade-in"
        }
      ],
      "buySubtotal": 1000,
      "sellCredit": 200,
      "payableAmount": 800,
      "shippingCharge": 50,
      "status": "Completed",
      "shippingStatus": "shipped",
      "trackingNumber": "TRK123456789",
      "shippingCarrier": "blue-dart",
      "shippingAddress": {
        "fullName": "John Doe",
        "addressLine1": "123 Main St",
        "city": "Mumbai",
        "state": "Maharashtra",
        "pincode": "400001"
      },
      "createdAt": "2026-05-13T10:00:00.000Z",
      "updatedAt": "2026-05-13T12:00:00.000Z"
    }
  ]
}
```

---

#### 2. Get Order By ID
**Endpoint:** `GET /api/users/trade-orders/:id`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Description:** Fetch detailed information about a specific order. Buy items can include bundle purchases with full bundle metadata and included book details.

**URL Parameters:**
```
id: <order_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "_id": "507f1f77bcf86cd799439051",
    "tradeOrderId": "TO-20260513-001",
    "buyItems": [
      {
        "bookId": "507f1f77bcf86cd799439011",
        "bundleId": null,
        "title": "Advanced Mathematics",
        "quantity": 1,
        "unitPrice": 399,
        "lineTotal": 399,
        "itemType": "buy",
        "bookSource": "book",
        "book": {
          "_id": "507f1f77bcf86cd799439011",
          "title": "Advanced Mathematics",
          "author": "John Smith",
          "originalPrice": 599,
          "sellingPrice": 399,
          "tradeInEnabled": true,
          "coverImage": "https://ik.imagekit.io/your_imagekit_id/books/advanced-math.jpg"
        }
      },
      {
        "bookId": "607f1f77bcf86cd799439055",
        "bundleId": "607f1f77bcf86cd799439055",
        "title": "Computer Science Semester Bundle",
        "quantity": 1,
        "unitPrice": 1499,
        "lineTotal": 1499,
        "itemType": "buy",
        "bookSource": "bundle",
        "bundleDetails": {
          "_id": "607f1f77bcf86cd799439055",
          "title": "Computer Science Semester Bundle",
          "bundleType": "admin",
          "bundleImage": "https://ik.imagekit.io/your_imagekit_id/bundles/cs-bundle.jpg",
          "bundleOriginalPrice": 1899,
          "bundleSellingPrice": 1499,
          "totalBooks": 3,
          "academicDistribution": [
            {
              "branchId": "507f1f77bcf86cd799439201",
              "branchName": "Computer Science",
              "departmentId": "507f1f77bcf86cd799439301",
              "departmentName": "Engineering",
              "collegeId": "507f1f77bcf86cd799439401",
              "collegeName": "IIT Mumbai",
              "universityId": "507f1f77bcf86cd799439501",
              "universityName": "Mumbai University",
              "semesters": [1, 2, 3]
            }
          ],
          "books": [
            {
              "_id": "507f1f77bcf86cd799439011",
              "title": "Data Structures",
              "author": "Alice Johnson",
              "sellingPrice": 599,
              "stock": 50,
              "academicDistribution": [
                {
                  "branchId": "507f1f77bcf86cd799439201",
                  "branchName": "Computer Science",
                  "departmentId": "507f1f77bcf86cd799439301",
                  "departmentName": "Engineering",
                  "collegeId": "507f1f77bcf86cd799439401",
                  "collegeName": "IIT Mumbai",
                  "universityId": "507f1f77bcf86cd799439501",
                  "universityName": "Mumbai University",
                  "semesters": [1, 2, 3]
                }
              ]
            }
          ]
        },
        "book": {
          "_id": "607f1f77bcf86cd799439055",
          "title": "Computer Science Semester Bundle",
          "bundleType": "admin",
          "bundleImage": "https://ik.imagekit.io/your_imagekit_id/bundles/cs-bundle.jpg",
          "bundleOriginalPrice": 1899,
          "bundleSellingPrice": 1499,
          "bundleBooks": [
            {
              "_id": "507f1f77bcf86cd799439011",
              "title": "Data Structures",
              "author": "Alice Johnson",
              "sellingPrice": 599,
              "stock": 50
            }
          ]
        }
      }
    ],
    "sellItems": [...],
    "buySubtotal": 1000,
    "sellCredit": 200,
    "payableAmount": 800,
    "shippingCharge": 50,
    "status": "Completed",
    "shippingStatus": "shipped",
    "trackingNumber": "TRK123456789",
    "shippingAddress": {...},
    "createdAt": "2026-05-13T10:00:00.000Z"
  }
}
```

#### 3. Reorder Order Books
**Endpoint:** `POST /api/users/trade-orders/:id/reorder`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Description:** Add only the buy-side books from a previous order back into the cart with their quantities. Exchange items from the order are ignored.

**URL Parameters:**
```
id: <order_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Order books added to cart successfully"
}
```

---

### Shipping & Tracking APIs

#### 1. Get Shipment Tracking Details
**Endpoint:** `GET /api/users/trade-orders/:orderId/shipping/track`

**Authentication:** Required (JWT Token)
**Role:** student, user

**Description:** Get real-time tracking information and shipping history for an order.

**URL Parameters:**
```
orderId: <order_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "tradeOrderId": "TO-20260513-001",
    "shippingStatus": "in_transit",
    "trackingNumber": "TRK123456789",
    "shippingCarrier": "blue-dart",
    "shippedAt": "2026-05-13T14:00:00.000Z",
    "estimatedDeliveryDate": "2026-05-16T18:00:00.000Z",
    "actualDeliveryDate": null,
    "shippingAddress": {
      "fullName": "John Doe",
      "phone": "9876543210",
      "addressLine1": "123 Main St",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001"
    },
    "timeline": [
      {
        "status": "pending",
        "timestamp": "2026-05-13T10:00:00.000Z",
        "description": "Order placed",
        "location": "Mumbai"
      },
      {
        "status": "processing",
        "timestamp": "2026-05-13T12:00:00.000Z",
        "description": "Shipment processing started",
        "location": "Mumbai Warehouse"
      },
      {
        "status": "shipped",
        "timestamp": "2026-05-13T14:00:00.000Z",
        "description": "Package shipped",
        "location": "Mumbai"
      },
      {
        "status": "in_transit",
        "timestamp": "2026-05-14T10:00:00.000Z",
        "description": "Out for delivery in transit",
        "location": "Delhi"
      }
    ]
  }
}
```

**Shipping Status Values:**
- `pending` - Order placed, awaiting processing
- `processing` - Preparing shipment
- `shipped` - Package has been picked up
- `in_transit` - Package is on its way
- `out_for_delivery` - Package is out for final delivery
- `delivered` - Package delivered successfully
- `cancelled` - Shipment cancelled

---

### Admin Shipping Management APIs

Shipping is a 3-step admin flow:
1. Initiate shipping for a completed order.
2. Update the shipping status as the parcel moves.
3. Open the tracking endpoint to view the full shipping record and timeline.

#### 1. Initiate Shipping for Order
**Endpoint:** `POST /api/admin/orders/:orderId/shipping/initiate`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Initiate shipping process for a completed order. Sets shipping status to 'processing'.

**URL Parameters:**
```
orderId: <order_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "shippingCarrier": "blue-dart",
  "trackingNumber": "TRK123456789",
  "estimatedDeliveryDate": "2026-05-16T18:00:00.000Z",
  "notes": "Priority shipment"
}
```

**Behavior:**
- Sets `shippingStatus` to `processing`.
- Stores the carrier, tracking number, and estimated delivery date.
- Adds the first timeline entry.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Shipping initiated successfully",
  "data": {
    "tradeOrderId": "TO-20260513-001",
    "shippingStatus": "processing",
    "trackingNumber": "TRK123456789",
    "shippingCarrier": "blue-dart",
    "estimatedDeliveryDate": "2026-05-16T18:00:00.000Z",
    "shippingTimeline": [
      {
        "status": "processing",
        "timestamp": "2026-05-13T12:00:00.000Z",
        "description": "Priority shipment",
        "location": ""
      }
    ]
  }
}
```

---

#### 2. Update Shipping Status
**Endpoint:** `PATCH /api/admin/orders/:orderId/shipping/status`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Update the shipping status and add tracking timeline events.

**URL Parameters:**
```
orderId: <order_id> (MongoDB ObjectId)
```

**Request Body:**
```json
{
  "shippingStatus": "shipped",
  "location": "Mumbai Warehouse",
  "description": "Package picked up and shipped"
}
```

**Behavior:**
- Accepts `pending`, `processing`, `shipped`, `in_transit`, `delivered`, or `cancelled`.
- Adds a timeline event for each update.
- Automatically sets `shippedAt` when status becomes `shipped`.
- Automatically sets `actualDeliveryDate` when status becomes `delivered`.

**Allowed Status Values:**
- `pending` - Initial status
- `processing` - Preparing for shipment
- `shipped` - Package shipped
- `in_transit` - Package in transit
- `out_for_delivery` - Package out for final delivery
- `delivered` - Package delivered (automatically sets actualDeliveryDate)
- `cancelled` - Shipment cancelled

**Success Response (200):**
```json
{
  "success": true,
  "message": "Shipping status updated successfully",
  "data": {
    "tradeOrderId": "TO-20260513-001",
    "shippingStatus": "shipped",
    "shippedAt": "2026-05-13T14:00:00.000Z",
    "shippingTimeline": [
      {
        "status": "processing",
        "timestamp": "2026-05-13T12:00:00.000Z",
        "description": "Shipment processing started"
      },
      {
        "status": "shipped",
        "timestamp": "2026-05-13T14:00:00.000Z",
        "description": "Package picked up and shipped",
        "location": "Mumbai Warehouse"
      }
    ]
  }
}
```

---

#### 3. Get Shipping Details By Order
**Endpoint:** `GET /api/admin/orders/:orderId/shipping/track`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** View a single order's shipping details, current status, tracking number, and timeline.

**URL Parameters:**
```
orderId: <order_id> (MongoDB ObjectId)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": {
    "tradeOrderId": "TO-20260513-001",
    "shippingStatus": "in_transit",
    "trackingNumber": "TRK123456789",
    "shippingCarrier": "blue-dart",
    "shippedAt": "2026-05-13T14:00:00.000Z",
    "estimatedDeliveryDate": "2026-05-16T18:00:00.000Z",
    "actualDeliveryDate": null,
    "shippingAddress": {
      "fullName": "John Doe",
      "phone": "9876543210",
      "addressLine1": "123 Main St",
      "city": "Mumbai",
      "state": "Maharashtra",
      "pincode": "400001"
    },
    "timeline": [
      {
        "status": "processing",
        "timestamp": "2026-05-13T12:00:00.000Z",
        "description": "Shipment processing started",
        "location": ""
      },
      {
        "status": "shipped",
        "timestamp": "2026-05-13T14:00:00.000Z",
        "description": "Package picked up and shipped",
        "location": "Mumbai Warehouse"
      }
    ]
  }
}
```

---

#### 4. Get All Orders with Shipping Status
**Endpoint:** `GET /api/admin/orders/shipping/all`

**Authentication:** Required (JWT Token)
**Role:** admin

**Description:** Fetch all orders with shipping information, with filtering and pagination.

**Query Parameters:**
```
page: <number> (optional, default: 1)
limit: <number> (optional, default: 10)
shippingStatus: <string> (optional, values: pending, processing, shipped, in_transit, delivered, cancelled)
search: <string> (optional, search by tradeOrderId, fullName, or trackingNumber)
```

**Success Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "tradeOrderId": "TO-20260513-001",
      "shippingStatus": "in_transit",
      "trackingNumber": "TRK123456789",
      "shippingCarrier": "blue-dart",
      "estimatedDeliveryDate": "2026-05-16T18:00:00.000Z",
      "actualDeliveryDate": null,
      "studentName": "John Doe",
      "studentEmail": "john@example.com",
      "buySubtotal": 1000,
      "payableAmount": 800,
      "createdAt": "2026-05-13T10:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

**Use Case:**
- Use this endpoint for the admin shipping dashboard, filters, and pagination.
- Use `GET /api/admin/orders/:orderId/shipping/track` when you need one order's full tracking history.

---

## Error Responses

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

### Common Error Codes

| HTTP Code | Error Type | Description |
|-----------|-----------|-------------|
| 400 | Bad Request | Invalid request parameters or validation failed |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | User doesn't have permission for this action |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource already exists (e.g., email/phone already registered) |
| 500 | Internal Server Error | Server error occurred |

### Example Error Responses

**Invalid Email (400):**
```json
{
  "success": false,
  "message": "Invalid email address"
}
```

**Missing Token (401):**
```json
{
  "success": false,
  "message": "No token provided, please authenticate"
}
```

**User Not Found (404):**
```json
{
  "success": false,
  "message": "Student not found"
}
```

**Email Already Exists (409):**
```json
{
  "success": false,
  "message": "Email already exists"
}
```

---

## API Base URL

```
http://localhost:PORT/api
```

Replace `PORT` with your server's port number (default: 5000)

---

## Common Request Examples

### Example 1: Complete Student Registration Flow

**Step 1:** Send Registration OTP
```bash
curl -X POST http://localhost:5000/api/students/send-register-otp \
  -H "Content-Type: application/json" \
  -d '{
    "fullName": "John Doe",
    "email": "john@example.com",
    "phone": "9876543210",
    "dateOfBirth": "2002-01-15",
    "gender": "Male",
    "city": "Mumbai",
    "state": "Maharashtra",
    "country": "India",
    "pincode": "400001",
    "permanentAddress": "123, Main Street, Mumbai"
  }'
```

**Step 2:** Verify OTP
```bash
curl -X POST http://localhost:5000/api/students/verify-register-otp \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "9876543210",
    "otp": "123456"
  }'
```

**Step 3:** Add Academic Details (After Login)
```bash
curl -X PUT http://localhost:5000/api/students/academic-details \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "universityId": "507f1f77bcf86cd799439011",
    "collegeId": "507f1f77bcf86cd799439012",
    "departmentId": "507f1f77bcf86cd799439013",
    "branchId": "507f1f77bcf86cd799439014",
    "enrollmentDate": "2020-07-20",
    "currentSemester": 5
  }'
```

### Example 2: Shopping Flow

**Step 1:** Get Books
```bash
curl -X GET http://localhost:5000/api/users/books \
  -H "Content-Type: application/json"
```

**Step 2:** Add to Cart
```bash
curl -X POST http://localhost:5000/api/users/cart \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "bookId": "507f1f77bcf86cd799439011",
    "quantity": 1
  }'
```

**Step 3:** Checkout
```bash
curl -X POST http://localhost:5000/api/users/cart/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "shippingAddress": "123, Main Street, Mumbai 400001",
    "shippingCharge": 40
  }'
```

**Step 4:** Create Razorpay Order
```bash
curl -X POST http://localhost:5000/api/users/trade-orders/TRD-2026-0001/payment/razorpay/order \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Step 5:** Verify Razorpay Payment
```bash
curl -X POST http://localhost:5000/api/users/trade-orders/TRD-2026-0001/payment/razorpay/verify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "razorpayOrderId": "order_QWERTY123",
    "razorpayPaymentId": "pay_QWERTY123",
    "razorpaySignature": "generated_signature"
  }'
```

---

## Notes

- All timestamps are in ISO 8601 format (UTC)
- Image uploads support: JPG, PNG, WEBP (max 5MB per image)
- Phone numbers must be 10 digits (Indian format)
- Email addresses are case-insensitive
- OTP expires after 10 minutes
- JWT tokens expire after 24 hours
- Soft delete is implemented (data is marked as deleted, not removed from database)

---

## Support

For API issues or questions, please contact the development team or create an issue in the project repository.

---

**Last Updated:** May 8, 2024
**API Version:** 1.0
