# Student Book Resale — API Documentation

Complete guide for Postman testing and frontend integration.

---

## Base URL

```
http://localhost:5000/api
```

---

## Authentication Overview

All protected routes require a Bearer token in the `Authorization` header:

```
Authorization: Bearer <token>
```

- **Student token** — obtained after OTP login
- **Admin token** — obtained after admin login

---

---

# PART 1 — POSTMAN TESTING FLOW

Follow these steps in order.

---

## STEP 1 — Admin Login

> Get the admin token first. You'll need it later to review student books.

**POST** `/api/admin/login`

**Headers:**

```
Content-Type: application/json
```

**Body (JSON):**

```json
{
    "email": "admin@example.com",
    "password": "yourpassword"
}
```

**Success Response:**

```json
{
    "success": true,
    "token": "eyJhbGci...",
    "data": {
        "_id": "...",
        "name": "Admin Name",
        "email": "admin@example.com",
        "role": "admin"
    }
}
```

> Save the `token` — use it as `Authorization: Bearer <token>` for all admin requests.

---

## STEP 2 — Student Registration (OTP Flow)

### 2a. Send Registration OTP

**POST** `/api/students/send-register-otp`

**Headers:**

```
Content-Type: multipart/form-data
```

**Body (form-data):**

| Key          | Type | Required | Description                 |
| ------------ | ---- | -------- | --------------------------- |
| fullName     | text | Yes      | Student full name           |
| phone        | text | Yes      | Phone number (receives OTP) |
| email        | text | No       | Email address               |
| profileImage | file | No       | Profile photo               |

**Success Response:**

```json
{
    "success": true,
    "message": "OTP sent successfully"
}
```

---

### 2b. Verify Registration OTP

**POST** `/api/students/verify-register-otp`

**Headers:**

```
Content-Type: application/json
```

**Body (JSON):**

```json
{
    "phone": "9876543210",
    "otp": "123456"
}
```

**Success Response:**

```json
{
  "success": true,
  "token": "eyJhbGci...",
  "data": { ... }
}
```

> Save the `token` — use it for all student requests.

---

## STEP 3 — Student Login (OTP Flow)

> If the student already exists, skip Step 2 and do this instead.

### 3a. Send Login OTP

**POST** `/api/students/send-login-otp`

**Headers:**

```
Content-Type: application/json
```

**Body (JSON):**

```json
{
    "phone": "9876543210"
}
```

---

### 3b. Verify Login OTP

**POST** `/api/students/verify-login-otp`

**Headers:**

```
Content-Type: application/json
```

**Body (JSON):**

```json
{
    "phone": "9876543210",
    "otp": "123456"
}
```

**Success Response:**

```json
{
  "success": true,
  "token": "eyJhbGci...",
  "data": { ... }
}
```

> Save the `token`.

---

## STEP 4 — Student Creates a Book Listing

**POST** `/api/student-books/`

**Headers:**

```
Authorization: Bearer <student_token>
Content-Type: multipart/form-data
```

**Body (form-data):**

| Key                  | Type | Required | Notes                                         |
| -------------------- | ---- | -------- | --------------------------------------------- |
| title                | text | **Yes**  | Book title                                    |
| author               | text | **Yes**  | Author name                                   |
| quantity             | text | **Yes**  | Min value: 1                                  |
| images               | file | **Yes**  | 1 to 4 image files. Key name must be `images` |
| publisherName        | text | No       | Publisher                                     |
| isbn                 | text | No       | ISBN-10 or ISBN-13 format                     |
| bookType             | text | No       | Default: `Old Book`                           |
| language             | text | No       | e.g. English, Hindi                           |
| edition              | text | No       | e.g. 3rd                                      |
| originalPrice        | text | No       | Price student expects (number)                |
| description          | text | No       | Book condition / notes                        |
| userBookStatus       | text | No       | `sell` or `not_sell` (default: `sell`)        |
| academicDistribution | text | No       | JSON string — see format below                |

**academicDistribution format (JSON string):**

```json
[
    {
        "branchId": "64abc123...",
        "semesters": [1, 2, 3]
    }
]
```

[{"branchId": "69d64adb5b0f13d66837e3ca","branchName": "Bachelor of Technology","departmentId": "69d64ab05b0f13d66837e3bf","departmentName": "INFORMATION TEACHNOLOGY","collegeId": "69d64a915b0f13d66837e3b2", "collegeName": "AD Patel Institute Of Technology","universityId": "69d649765b0f13d66837e391",
"universityName": "CHARUTR VIDHYA MANDAL","semesters": [1,2,3,4,5,6,7,8]}]

> `branchId` must be a valid ObjectId from your branches collection.
> `semesters` must be between 1 and the branch's duration.

**Success Response (201):**

```json
{
  "success": true,
  "message": "Student book created successfully",
  "data": {
    "_id": "64xyz...",
    "title": "Data Structures",
    "author": "Mark Allen Weiss",
    "adminStatus": "pending",
    "userBookStatus": "sell",
    "saleStatus": "available",
    "images": ["https://ik.imagekit.io/..."],
    ...
  }
}
```

> Note the `_id` — you'll need it for the next steps.

---

## STEP 5 — Student Views Their Book Listings

**GET** `/api/student-books/my-books`

**Headers:**

```
Authorization: Bearer <student_token>
```

**Optional Query Params:**

| Param          | Values                            | Description                              |
| -------------- | --------------------------------- | ---------------------------------------- |
| search         | string                            | Search by title, author, ISBN, publisher |
| adminStatus    | pending / accepted / rejected     | Filter by admin review status            |
| userBookStatus | sell / not_sell                   | Filter by student's selling status       |
| saleStatus     | available / partially_sold / sold | Filter by sale status                    |
| page           | number                            | Page number for pagination               |
| limit          | number                            | Results per page                         |

**Example:**

```
GET /api/student-books/my-books?adminStatus=pending&page=1&limit=10
```

**Success Response (200):**

```json
{
    "success": true,
    "data": [
        {
            "_id": "64xyz...",
            "title": "Data Structures",
            "author": "Mark Allen Weiss",
            "images": ["https://ik.imagekit.io/..."],
            "userBookStatus": "sell",
            "adminStatus": "pending"
        }
    ],
    "pagination": {
        "total": 5,
        "page": 1,
        "limit": 10,
        "totalPages": 1
    },
    "meta": {
        "totalBooks": 5,
        "pendingBooks": 3,
        "acceptedBooks": 1,
        "rejectedBooks": 1
    }
}
```

---

## STEP 6 — Student Views a Single Book

**GET** `/api/student-books/my-books/:id`

**Headers:**

```
Authorization: Bearer <student_token>
```

**Success Response (200):**

```json
{
    "success": true,
    "data": {
        "_id": "64xyz...",
        "title": "Data Structures",
        "author": "Mark Allen Weiss",
        "publisherName": "Pearson",
        "isbn": "9780132576277",
        "language": "English",
        "edition": "3rd",
        "originalPrice": 500,
        "quantity": 2,
        "description": "Good condition, minor highlights",
        "images": ["https://ik.imagekit.io/..."],
        "userBookStatus": "sell",
        "adminStatus": "pending",
        "adminPricePercentage": null,
        "adminSuggestedPrice": null,
        "adminDescription": "",
        "rejectionReason": "",
        "saleStatus": "available",
        "academicDistribution": [
            {
                "branchId": "...",
                "branchName": "Computer Science",
                "departmentId": "...",
                "departmentName": "Engineering",
                "collegeId": "...",
                "collegeName": "ABC College",
                "universityId": "...",
                "universityName": "XYZ University",
                "semesters": [1, 2]
            }
        ],
        "createdAt": "2026-05-08T10:00:00.000Z"
    }
}
```

---

## STEP 7 — Student Updates a Book (Only While Pending)

**PUT** `/api/student-books/:id`

**Headers:**

```
Authorization: Bearer <student_token>
Content-Type: multipart/form-data
```

> Only works when `adminStatus === "pending"`. Returns 400 error otherwise.

**Body (form-data):** Same fields as create. All fields are optional — only send what you want to update.

| Key                  | Type | Notes                                  |
| -------------------- | ---- | -------------------------------------- |
| title                | text | Optional                               |
| author               | text | Optional                               |
| quantity             | text | Optional, min 1                        |
| images               | file | Optional, replaces all existing images |
| publisherName        | text | Optional                               |
| isbn                 | text | Optional                               |
| bookType             | text | Optional                               |
| language             | text | Optional                               |
| edition              | text | Optional                               |
| originalPrice        | text | Optional                               |
| description          | text | Optional                               |
| academicDistribution | text | Optional, JSON string                  |

**Error if not pending (400):**

```json
{
    "success": false,
    "message": "You can update book details only when admin status is pending"
}
```

---

## STEP 8 — Student Pauses / Resumes Selling

**PATCH** `/api/student-books/:id/status`

**Headers:**

```
Authorization: Bearer <student_token>
Content-Type: application/json
```

> Only works when `adminStatus === "pending"`.

**Body (JSON):**

```json
{
    "userBookStatus": "not_sell"
}
```

> Values: `sell` or `not_sell`

**Success Response (200):**

```json
{
  "success": true,
  "message": "Student book status updated successfully",
  "data": { ... }
}
```

---

## STEP 9 — Admin Views All Student Book Submissions

**GET** `/api/admin-student-books/`

**Headers:**

```
Authorization: Bearer <admin_token>
```

**Optional Query Params:**

| Param          | Values                            | Description                              |
| -------------- | --------------------------------- | ---------------------------------------- |
| search         | string                            | Search by title, author, ISBN, publisher |
| adminStatus    | pending / accepted / rejected     | Filter by review status                  |
| userBookStatus | sell / not_sell                   | Filter by student's selling status       |
| saleStatus     | available / partially_sold / sold | Filter by sale status                    |
| page           | number                            | Page number                              |
| limit          | number                            | Results per page                         |

**Example:**

```
GET /api/admin-student-books/?adminStatus=pending&page=1&limit=20
```

**Success Response (200):**

```json
{
    "success": true,
    "data": [
        {
            "_id": "64xyz...",
            "userId": "...",
            "userName": "Ravi Sharma",
            "userEmail": "ravi@example.com",
            "userPhone": "9876543210",
            "title": "Data Structures",
            "author": "Mark Allen Weiss",
            "publisherName": "Pearson",
            "images": ["https://ik.imagekit.io/..."],
            "userBookStatus": "sell",
            "adminStatus": "pending"
        }
    ],
    "pagination": {
        "total": 12,
        "page": 1,
        "limit": 20,
        "totalPages": 1
    },
    "meta": {
        "totalBooks": 12,
        "pendingBooks": 8,
        "acceptedBooks": 3,
        "rejectedBooks": 1
    }
}
```

---

## STEP 10 — Admin Views a Single Book (Full Details)

**GET** `/api/admin-student-books/:id`

**Headers:**

```
Authorization: Bearer <admin_token>
```

**Success Response (200):**

```json
{
  "success": true,
  "data": {
    "_id": "64xyz...",
    "userId": "...",
    "userName": "Ravi Sharma",
    "userEmail": "ravi@example.com",
    "userPhone": "9876543210",
    "title": "Data Structures",
    "author": "Mark Allen Weiss",
    "publisherName": "Pearson",
    "isbn": "9780132576277",
    "bookType": "Old Book",
    "language": "English",
    "edition": "3rd",
    "originalPrice": 500,
    "quantity": 2,
    "description": "Good condition, minor highlights",
    "images": ["https://ik.imagekit.io/..."],
    "userBookStatus": "sell",
    "adminStatus": "pending",
    "adminPricePercentage": null,
    "adminSuggestedPrice": null,
    "adminDescription": "",
    "rejectionReason": "",
    "saleStatus": "available",
    "academicDistribution": [ ... ],
    "createdAt": "2026-05-08T10:00:00.000Z",
    "updatedAt": "2026-05-08T10:00:00.000Z"
  }
}
```

---

## STEP 11 — Admin Approves a Book

**PATCH** `/api/admin-student-books/:id/review`

**Headers:**

```
Authorization: Bearer <admin_token>
Content-Type: application/json
```

> **Blocked if `userBookStatus === "not_sell"`** — the student has paused their listing. Admin must wait until the student resumes selling (`userBookStatus: "sell"`) before approving or rejecting.

**Error when student has paused listing (400):**

```json
{
  "success": false,
  "message": "Cannot review this book because the student has marked it as not for sale"
}
```

**Body (JSON) — Approve:**

```json
{
    "adminStatus": "accepted",
    "adminPricePercentage": 70,
    "adminSuggestedPrice": 350,
    "adminDescription": "Good condition. Approved for resale."
}
```

> If you only send `adminPricePercentage` without `adminSuggestedPrice`, the system auto-calculates:
> `adminSuggestedPrice = (originalPrice × adminPricePercentage) / 100`

**Success Response (200):**

```json
{
  "success": true,
  "message": "Student book accepted successfully",
  "data": {
    "_id": "64xyz...",
    "adminStatus": "accepted",
    "adminPricePercentage": 70,
    "adminSuggestedPrice": 350,
    "adminDescription": "Good condition. Approved for resale.",
    "rejectionReason": "",
    ...
  }
}
```

---

## STEP 12 — Admin Rejects a Book

**PATCH** `/api/admin-student-books/:id/review`

**Headers:**

```
Authorization: Bearer <admin_token>
Content-Type: application/json
```

> **Same restriction applies** — if `userBookStatus === "not_sell"`, this call will also return 400. Both approve and reject are blocked until the student sets their status back to `"sell"`.

**Body (JSON) — Reject:**

```json
{
    "adminStatus": "rejected",
    "rejectionReason": "Book is too damaged for resale."
}
```

> `rejectionReason` is **required** when rejecting. Will return 400 if missing.

**Success Response (200):**

```json
{
  "success": true,
  "message": "Student book rejected successfully",
  "data": {
    "_id": "64xyz...",
    "adminStatus": "rejected",
    "rejectionReason": "Book is too damaged for resale.",
    "adminPricePercentage": null,
    "adminSuggestedPrice": null,
    ...
  }
}
```

---

## STEP 13 — Student Deletes a Book (Only While Pending)

**DELETE** `/api/student-books/:id`

**Headers:**

```
Authorization: Bearer <student_token>
```

> Only works when `adminStatus === "pending"`. Soft delete — sets `deletedAt` timestamp.

**Success Response (200):**

```json
{
    "success": true,
    "message": "Student book deleted successfully"
}
```

**Error if not pending (400):**

```json
{
    "success": false,
    "message": "You can delete book only when admin status is pending"
}
```

---

---

# PART 2 — FRONTEND DEVELOPER GUIDE

---

## Status Fields Explained

Every student book has three independent status fields:

| Field            | Who Controls  | Values                              | Meaning                   |
| ---------------- | ------------- | ----------------------------------- | ------------------------- |
| `adminStatus`    | Admin         | `pending` `accepted` `rejected`     | Review state              |
| `userBookStatus` | Student       | `sell` `not_sell`                   | Student can pause listing |
| `saleStatus`     | System (auto) | `available` `partially_sold` `sold` | Inventory tracking        |

---

## What to Show on Student Side

### Book List Card

Use this data from `GET /api/student-books/my-books`:

```
_id, title, author, images[0], userBookStatus, adminStatus
```

**Status badges to show:**

| adminStatus | Badge Color   | Label        |
| ----------- | ------------- | ------------ |
| `pending`   | Yellow/Orange | Under Review |
| `accepted`  | Green         | Approved     |
| `rejected`  | Red           | Rejected     |

---

### Book Detail Page

Use data from `GET /api/student-books/my-books/:id`.

**Conditional UI rules:**

```
if adminStatus === "pending":
    Show: Edit button, Delete button, Pause/Resume toggle
    Hide: adminSuggestedPrice, adminDescription, rejectionReason

if adminStatus === "accepted":
    Show: adminSuggestedPrice, adminPricePercentage, adminDescription
    Hide: Edit button, Delete button
    Message: "Your book has been approved!"

if adminStatus === "rejected":
    Show: rejectionReason
    Hide: Edit button, Delete button
    Message: "Your book was not approved"
```

**Fields to display on detail page:**

```
Title, Author, Publisher, ISBN, Edition, Language, Book Type
Original Price (student's expected price)
Quantity
Description
Images (carousel/grid)
Academic Distribution (branch name + semesters)
```

**After approval, also show:**

```
Admin Suggested Price   → adminSuggestedPrice
Admin Price Percentage  → adminPricePercentage (e.g. "70% of original price")
Admin Note              → adminDescription
```

**After rejection, also show:**

```
Rejection Reason  → rejectionReason
```

---

### My Books — Filter Tabs

You can build tabs using the `meta` counts from the list response:

```json
"meta": {
  "totalBooks": 5,
  "pendingBooks": 3,
  "acceptedBooks": 1,
  "rejectedBooks": 1
}
```

Use `?adminStatus=pending`, `?adminStatus=accepted`, `?adminStatus=rejected` as query params to filter.

---

### Pagination

When `page` and `limit` are sent, the response includes:

```json
"pagination": {
  "total": 20,
  "page": 1,
  "limit": 10,
  "totalPages": 2
}
```

If pagination params are not sent, `pagination` is `null` and all records are returned.

---

## What to Show on Admin Side

### Book List (Dashboard Table)

Use data from `GET /api/admin-student-books/`:

**Columns to show:**

```
Book Title | Author | Student Name | Student Phone | adminStatus | userBookStatus | Actions
```

**Filter options to build:**

- Dropdown: `adminStatus` (All / Pending / Accepted / Rejected)
- Search: title, author, ISBN, publisher

**Dashboard counters from `meta`:**

```
Total Submissions  → meta.totalBooks
Pending Review     → meta.pendingBooks
Approved           → meta.acceptedBooks
Rejected           → meta.rejectedBooks
```

---

### Book Review Page (Admin)

Use data from `GET /api/admin-student-books/:id`.

**Show all book details** plus student contact info:

```
Student Name   → userName
Student Email  → userEmail
Student Phone  → userPhone
```

**Block the review form when `userBookStatus === "not_sell"`:**

```
if userBookStatus === "not_sell":
    Disable Approve and Reject buttons
    Show warning: "Student has paused this listing. Review is not allowed until they resume selling."
```

**Review form fields:**

For **Approve:**

```
adminStatus         = "accepted"
adminPricePercentage  (optional, 0–100)
adminSuggestedPrice   (optional, auto-calculated if only % is given)
adminDescription      (optional, notes for student)
```

For **Reject:**

```
adminStatus    = "rejected"
rejectionReason  (required, cannot be empty)
```

---

## Create Book — Form Fields Reference

For building the student book submission form:

| Field                | Input Type   | Required | Validation                     |
| -------------------- | ------------ | -------- | ------------------------------ |
| title                | text         | Yes      | Cannot be empty                |
| author               | text         | Yes      | Cannot be empty                |
| quantity             | number       | Yes      | Min 1                          |
| images               | file (multi) | Yes      | 1 to 4 files                   |
| publisherName        | text         | No       | —                              |
| isbn                 | text         | No       | ISBN-10 or ISBN-13 format      |
| bookType             | text         | No       | Default: `Old Book`            |
| language             | text         | No       | —                              |
| edition              | text         | No       | —                              |
| originalPrice        | number       | No       | Min 0                          |
| description          | textarea     | No       | —                              |
| userBookStatus       | select       | No       | `sell` or `not_sell`           |
| academicDistribution | —            | No       | Handled via branch selector UI |

> The form must use `multipart/form-data` encoding (not JSON) because of image uploads.
> `academicDistribution` must be sent as a JSON string (not an object) when using form-data.

---

## Academic Distribution — How to Build the Selector

`academicDistribution` targets which branches and semesters the book is relevant for.

**Data flow for dropdown:**

```
University → College → Department → Branch → Semesters
```

**Fetch endpoints (use existing API):**

```
GET /api/universities
GET /api/colleges?universityId=...
GET /api/departments?collegeId=...
GET /api/branches?departmentId=...
```

**What to send:**

```json
[
    {
        "branchId": "<ObjectId from branches>",
        "semesters": [1, 2, 3]
    }
]
```

Serialize as JSON string before appending to FormData:

```js
formData.append('academicDistribution', JSON.stringify(academicDistribution));
```

---

## Error Response Format

All error responses follow this shape:

```json
{
    "success": false,
    "message": "Error description here"
}
```

**Common HTTP status codes:**

| Code | Meaning                                                    |
| ---- | ---------------------------------------------------------- |
| 400  | Bad Request — validation failed or action not allowed      |
| 401  | Unauthorized — missing or invalid token                    |
| 403  | Forbidden — wrong role (student hitting admin route, etc.) |
| 404  | Not Found — book doesn't exist or was deleted              |
| 500  | Internal Server Error                                      |

---

## API Endpoint Summary

### Student Endpoints (require student token)

| Method | Endpoint                          | Description                         |
| ------ | --------------------------------- | ----------------------------------- |
| POST   | `/api/student-books/`             | Create new book listing             |
| GET    | `/api/student-books/my-books`     | Get all my books (with filters)     |
| GET    | `/api/student-books/my-books/:id` | Get single book details             |
| PUT    | `/api/student-books/:id`          | Update book (pending only)          |
| PATCH  | `/api/student-books/:id/status`   | Change sell/not_sell (pending only) |
| DELETE | `/api/student-books/:id`          | Soft delete book (pending only)     |

### Admin Endpoints (require admin token)

| Method | Endpoint                              | Description                  |
| ------ | ------------------------------------- | ---------------------------- |
| GET    | `/api/admin-student-books/`           | List all student submissions |
| GET    | `/api/admin-student-books/:id`        | Get full details of one book |
| PATCH  | `/api/admin-student-books/:id/review` | Approve or reject a book     |

### Auth Endpoints

| Method | Endpoint                            | Description                 |
| ------ | ----------------------------------- | --------------------------- |
| POST   | `/api/admin/login`                  | Admin login                 |
| POST   | `/api/admin/register`               | Create admin account        |
| POST   | `/api/students/send-register-otp`   | Student registration step 1 |
| POST   | `/api/students/verify-register-otp` | Student registration step 2 |
| POST   | `/api/students/send-login-otp`      | Student login step 1        |
| POST   | `/api/students/verify-login-otp`    | Student login step 2        |
