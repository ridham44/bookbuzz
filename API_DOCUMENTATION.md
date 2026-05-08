# BookBuzz API Documentation - Student & User APIs

Complete guide for all Student and User-related API endpoints in BookBuzz application.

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
8. [Error Responses](#error-responses)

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
      "status": "Active"
    },
    {
      "_id": "507f1f77bcf86cd799439012",
      "fullName": "Jane Smith",
      "email": "jane@example.com",
      "phone": "9876543211",
      "role": "student",
      "status": "Active"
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
```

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

### 4. Add Sell Book to Cart
**Endpoint:** `POST /api/users/cart/sell`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Add a used book for selling/trading to cart.

**Request Body:**
```json
{
  "bookId": "507f1f77bcf86cd799439011",
  "quantity": 1,
  "condition": "Good",
  "askingPrice": 250
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Sell book added to cart successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439021",
    "sellItems": [
      {
        "_id": "507f1f77bcf86cd799439023",
        "bookId": "507f1f77bcf86cd799439011",
        "quantity": 1,
        "condition": "Good",
        "askingPrice": 250,
        "title": "Advanced Mathematics"
      }
    ]
  }
}
```

---

### 5. Get My Cart
**Endpoint:** `GET /api/users/cart`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Retrieve the current student's shopping cart with all items.

**Success Response (200):**
```json
{
  "success": true,
  "message": "Cart fetched successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439021",
    "studentId": "507f1f77bcf86cd799439001",
    "items": [
      {
        "_id": "507f1f77bcf86cd799439022",
        "bookId": {
          "_id": "507f1f77bcf86cd799439011",
          "title": "Advanced Mathematics",
          "author": "John Smith",
          "sellingPrice": 399,
          "stock": 50
        },
        "quantity": 1,
        "subtotal": 399
      }
    ],
    "totalAmount": 399,
    "totalItems": 1,
    "status": "Active"
  }
}
```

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

**Description:** Remove a book from the sell cart.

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

**Description:** Proceed to checkout and create purchase order from cart items.

**Request Body:**
```json
{
  "shippingAddress": "123, Main Street, Mumbai 400001",
  "paymentMethod": "Card",
  "applyPromoCode": "SAVE10"
}
```

**Success Response (200):**
```json
{
  "success": true,
  "message": "Checkout successful",
  "data": {
    "orderId": "507f1f77bcf86cd799439031",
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
    "status": "Pending",
    "createdAt": "2024-05-08T10:30:00Z"
  }
}
```

---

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

### 1. Create Student Book (List for Sale)
**Endpoint:** `POST /api/student-books`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Create a new listing for a used book to sell or trade.

**Headers:**
```
Content-Type: multipart/form-data
```

**Request Body:**
```json
{
  "title": "Advanced Mathematics",
  "author": "John Smith",
  "isbn": "978-3-16-148410-0",
  "edition": "2nd",
  "condition": "Good",
  "askingPrice": 250,
  "description": "Book in good condition, minimal markings",
  "images": <file1>, <file2>, <file3>, <file4>
}
```

**Success Response (201):**
```json
{
  "success": true,
  "message": "Student book created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439041",
    "studentId": "507f1f77bcf86cd799439001",
    "title": "Advanced Mathematics",
    "author": "John Smith",
    "isbn": "978-3-16-148410-0",
    "edition": "2nd",
    "condition": "Good",
    "askingPrice": 250,
    "description": "Book in good condition, minimal markings",
    "images": ["image_url_1", "image_url_2"],
    "status": "Active",
    "createdAt": "2024-05-08T10:30:00Z"
  }
}
```

---

### 2. Get My Student Books
**Endpoint:** `GET /api/student-books/my-books`

**Authentication:** Required (JWT Token)
**Role:** student

**Description:** Retrieve all books listed by the current student.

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
  "message": "Student books fetched successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439041",
      "title": "Advanced Mathematics",
      "author": "John Smith",
      "edition": "2nd",
      "condition": "Good",
      "askingPrice": 250,
      "status": "Active",
      "images": ["image_url_1"],
      "createdAt": "2024-05-08T10:30:00Z"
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
    "isbn": "978-3-16-148410-0",
    "edition": "2nd",
    "condition": "Good",
    "askingPrice": 250,
    "description": "Book in good condition, minimal markings",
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
  "status": "Sold"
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
    "paymentMethod": "Card"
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
