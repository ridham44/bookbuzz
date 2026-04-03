# BookBuzz API Guide

This README explains how to use the user-facing book APIs:

- `GET /api/users/books` (public)
- `GET /api/users/books/academic` (student auth required)
- Student cart APIs under `/api/users/cart` (student auth required)

## Base URL

Use your server URL, for example:

- `http://localhost:5000`

So full endpoints become:

- `http://localhost:5000/api/users/books`
- `http://localhost:5000/api/users/books/academic`
- `http://localhost:5000/api/users/cart`

## 1) Public Books API

### Endpoint

`GET /api/users/books`

### Auth

No token required.

### Query Filters

All filters are optional.

- `search` : text search in title, author, publisherName, isbn, language, edition
- `bookType` : `Old Book` or `New Book`
- `language` : language text (partial match)
- `publisherId` : publisher ObjectId
- `branchId` : branch ObjectId (filters books distributed to this branch)
- `semester` : number (works with `branchId`; checks semester inside academic distribution)
- `minPrice` : minimum `sellingPrice`
- `maxPrice` : maximum `sellingPrice`
- `page` : page number for pagination
- `limit` : records per page for pagination

### Pagination Rules

- Pagination is applied **only when both** `page` and `limit` are provided.
- If `page` and `limit` are missing, API returns **all matching books**.

### Example Requests

Get all active books:

```bash
curl "http://localhost:5000/api/users/books"
```
curl "http://localhost:5000/api/users/books?search=physics&minPrice=100&maxPrice=500"
```

Branch + semester filter:

```bash
curl "http://localhost:5000/api/users/books?branchId=67f01c2a88f7c7f2f6a1abcd&semester=3"
```

With pagination:

```bash
curl "http://localhost:5000/api/users/books?search=math&page=1&limit=10"
```

### Response Shape

Without pagination:

  "total": 0
}
```

With pagination:

```json
{
  "success": true,
    "limit": 10,
    "totalPages": 5
  }
}
```

## 2) Student Academic Books API

### Endpoint

`GET /api/users/books/academic`

### Auth

Student token required.
```http
Authorization: Bearer <student_access_token>
```

### What This API Returns

- Books mapped to the logged-in student's `branchId`
- If `currentSemester` exists, only books valid for that semester are returned
- Student must exist and must complete academic details

If academic details are not completed, API returns error:

```json
{
  "success": false,
  "message": "Please complete academic details first"
}
```

### Query Filters

All filters are optional:

- `search`
- `bookType`
- `language`
- `minPrice`
- `maxPrice`
- `page`
- `limit`
- Pagination is applied only when both `page` and `limit` are provided.
- If pagination is not provided, API returns all matching books for that logged-in student context.

### Example Requests

Without pagination:

```bash
curl "http://localhost:5000/api/users/books/academic" \
```

With filters + pagination:

```bash
curl "http://localhost:5000/api/users/books/academic?search=chemistry&minPrice=100&page=2&limit=5" \
  -H "Authorization: Bearer <student_access_token>"
```

### Response Shape

Without pagination:

```json
{
  "success": true,
  "data": [],
  "pagination": null,
  "total": 0,
  "studentAcademicContext": {
    "branchId": "67f01c2a88f7c7f2f6a1abcd",
    "semester": 4
  }
{
  "success": true,
  "data": [],
  "pagination": {
    "total": 15,
    "page": 1,
    "limit": 10,
    "totalPages": 2
  },
    "branchId": "67f01c2a88f7c7f2f6a1abcd",
    "semester": 4
  }
}
```

## Notes

- These are user APIs separated from admin book APIs.
- Admin routes still exist under `/api/books`.
- User routes are under `/api/users`.
- Frontend integration for admin book APIs is documented in `BOOK_API_FRONTEND_README.md`.

## 3) Student Cart APIs (Buy & Sell)

All cart APIs are for logged-in students only. Students can add new books to **buy** and old books to **sell** (trade-in) in the same cart.

### Auth Header

```http
Authorization: Bearer <student_access_token>
```

---

## 3.1 Add New Book To Buy

### Endpoint

`POST /api/users/cart`

### Request Body

```json
{
  "bookId": "67f01c2a88f7c7f2f6a1abcd",
  "quantity": 2
}
```

### Rules

- `bookId` is required (ObjectId of the book to purchase).
- `quantity` must be an integer greater than 0.
- If the same book already exists in the buy cart, the quantity is increased.
- Quantity cannot exceed available book stock.
- Book must exist and be active (not deleted).

### Response

```json
{
  "success": true,
  "message": "Book added to cart successfully",
  "data": {
    "studentId": "67f0...",
    "totalItems": 3,
    "totalBuyItems": 2,
    "totalSellItems": 1,
    "buySubtotal": 998,
    "sellCredit": 250,
    "payableAmount": 748,
    "items": []
  }
}
```

---

## 3.2 Add Old Book To Sell (Trade-In)

### Endpoint

`POST /api/users/cart/sell`

### Request Body

```json
{
  "bookId": "67f01c2a88f7c7f2f6a1abcd",
  "quantity": 1
}
```

### Parameters

- `bookId` (required): ObjectId of the old book to sell.
- `quantity` (required): Number of copies to sell (integer, > 0).

### Rules

- Book must be active and have `tradeInEnabled = true`.
- Quantity must be greater than 0.
- Same book can be added to both buy and sell sections of the cart.
- Sell items are kept separate from buy items internally.
- Sell credit is calculated only from admin-set `buybackPercentage`.

### Response

```json
{
  "success": true,
  "message": "Old book added to cart for trade-in",
  "data": {
    "studentId": "67f0...",
    "totalItems": 3,
    "totalBuyItems": 2,
    "totalSellItems": 1,
    "buySubtotal": 998,
    "sellCredit": 250,
    "payableAmount": 748,
    "items": []
  }
}
```

---

## 3.3 Get Cart (Both Buy & Sell)

### Endpoint

`GET /api/users/cart`

### Response

Returns the complete cart with both buy and sell items, calculated totals, and trade-in credit.

```json
{
  "success": true,
  "data": {
    "studentId": "67f0...",
    "totalItems": 3,
    "totalBuyItems": 2,
    "totalSellItems": 1,
    "buySubtotal": 998,
    "sellCredit": 250,
    "payableAmount": 748,
    "items": [
      {
        "bookId": "67f0...",
        "title": "Physics Fundamentals",
        "author": "H.C. Verma",
        "edition": "4th",
        "quantity": 2,
        "unitPrice": 499,
        "lineTotal": 998,
        "itemType": "buy",
        "stock": 10
      },
      {
        "bookId": "67f1...",
        "title": "Modern Chemistry",
        "author": "Unknown",
        "edition": "3rd",
        "quantity": 1,
        "originalPrice": 350,
        "buybackPercentage": 80,
        "unitCredit": 280,
        "lineCredit": 280,
        "itemType": "sell"
      }
    ],
    "buyItems": [...],
    "sellItems": [...]
  }
}
```

### Response Breakdown

- `totalItems`: Total count of all items (buy + sell).
- `totalBuyItems`: Count of items to purchase.
- `totalSellItems`: Count of items to sell.
- `buySubtotal`: Sum of all buy item line totals.
- `sellCredit`: Sum of all sell item trade-in credits.
- `payableAmount`: Final amount to pay = max(buySubtotal - sellCredit, 0).
- `itemType`: Either `buy` or `sell`.
- For **buy items**: `unitPrice`, `lineTotal`, `stock`.
- For **sell items**: `originalPrice`, `buybackPercentage`, `unitCredit`, `lineCredit`.

---

## 3.4 Update Buy Item Quantity

### Endpoint

`PUT /api/users/cart/:bookId`

### Request Body

```json
{
  "quantity": 3
}
```

### Rules

- Updates quantity for a **buy** item only.
- `quantity` must be an integer greater than 0.
- Cannot exceed available stock.

### Response

```json
{
  "success": true,
  "message": "Cart item quantity updated",
  "data": { ... }
}
```

---

## 3.5 Update Sell Item Quantity

### Endpoint

`PUT /api/users/cart/sell/:bookId`

### Request Body

```json
{
  "quantity": 2
}
```

### Rules

- Updates quantity for a **sell** item only.
- `quantity` must be an integer greater than 0.

### Response

```json
{
  "success": true,
  "message": "Sell item quantity updated",
  "data": { ... }
}
```

---

## 3.6 Remove One Buy Item From Cart

### Endpoint

`DELETE /api/users/cart/:bookId`

### Behavior

- Removes a specific book from the **buy** section of the cart.

### Response

```json
{
  "success": true,
  "message": "Item removed from cart",
  "data": { ... }
}
```

---

## 3.7 Remove One Sell Item From Cart

### Endpoint

`DELETE /api/users/cart/sell/:bookId`

### Behavior

- Removes a specific book from the **sell** section of the cart.

### Response

```json
{
  "success": true,
  "message": "Sell item removed from cart",
  "data": { ... }
}
```

---

## 3.8 Checkout (Finalize Order with Trade-In)

### Endpoint

`POST /api/users/cart/checkout`

### Request Body

```json
{}
```

No body required. Checkout uses all current cart items.

### What Happens

1. **Validates** all items in cart (buy + sell).
2. **Calculates** totals:
   - `buySubtotal` = sum of all buy items.
   - `sellCredit` = sum of all sell item trade-in credits.
   - `payableAmount` = max(buySubtotal - sellCredit, 0).
3. **Updates stock**:
   - Buy items: Stock decremented by quantity.
   - Sell items: Stock incremented by quantity.
4. **Creates TradeOrder** with all transaction details.
5. **Clears cart** after successful checkout.

### Trade-In Calculation

For each sell item:

```
creditValue = originalPrice × (buybackPercentage ÷ 100) × quantity
```

**Example:**

- Old book original price: ₹400
- Buyback percentage set by admin: 80%
- Quantity: 2

```
Credit = 400 × 0.80 × 2 = ₹640
```

### Response

```json
{
  "success": true,
  "message": "Order placed successfully",
  "data": {
    "tradeOrderId": "TO-20260402-67f0...",
    "studentId": "67f0...",
    "buySubtotal": 998,
    "sellCredit": 576,
    "payableAmount": 422,
    "buyItems": [
      {
        "bookId": "67f0...",
        "title": "Physics Fundamentals",
        "quantity": 2,
        "unitPrice": 499,
        "lineTotal": 998
      }
    ],
    "sellItems": [
      {
        "bookId": "67f1...",
        "title": "Chemistry Old Edition",
        "quantity": 2,
        "originalPrice": 400,
        "buybackPercentage": 80,
        "unitCredit": 320,
        "lineCredit": 640
      }
    ],
    "status": "Pending",
    "createdAt": "2026-04-02T10:30:00Z"
  }
}
```

---

## 3.9 Clear Entire Cart

### Endpoint

`DELETE /api/users/cart`

### Behavior

- Removes all items (both buy and sell) from the student's cart.
- Does not clear cart if checkout is in progress.

### Response

```json
{
  "success": true,
  "message": "Cart cleared",
  "data": {
    "studentId": "67f0...",
    "totalItems": 0,
    "totalBuyItems": 0,
    "totalSellItems": 0,
    "buySubtotal": 0,
    "sellCredit": 0,
    "payableAmount": 0,
    "items": [],
    "buyItems": [],
    "sellItems": []
  }
}
```

---

## Quick Curl Examples

### Add new book to buy:

```bash
curl -X POST "http://localhost:5000/api/users/cart" \
  -H "Authorization: Bearer <student_access_token>" \
  -H "Content-Type: application/json" \
  -d '{"bookId":"67f01c2a88f7c7f2f6a1abcd","quantity":1}'
```

### Add old book to sell (trade-in):

```bash
curl -X POST "http://localhost:5000/api/users/cart/sell" \
  -H "Authorization: Bearer <student_access_token>" \
  -H "Content-Type: application/json" \
  -d '{"bookId":"67f01c2a88f7c7f2f6a1abcd","quantity":1}'
```

### Get full cart:

```bash
curl "http://localhost:5000/api/users/cart" \
  -H "Authorization: Bearer <student_access_token>"
```

### Update buy item quantity:

```bash
curl -X PUT "http://localhost:5000/api/users/cart/67f01c2a88f7c7f2f6a1abcd" \
  -H "Authorization: Bearer <student_access_token>" \
  -H "Content-Type: application/json" \
  -d '{"quantity":3}'
```

### Update sell item quantity:

```bash
curl -X PUT "http://localhost:5000/api/users/cart/sell/67f01c2a88f7c7f2f6a1abcd" \
  -H "Authorization: Bearer <student_access_token>" \
  -H "Content-Type: application/json" \
  -d '{"quantity":2}'
```

### Remove buy item:

```bash
curl -X DELETE "http://localhost:5000/api/users/cart/67f01c2a88f7c7f2f6a1abcd" \
  -H "Authorization: Bearer <student_access_token>"
```

### Remove sell item:

```bash
curl -X DELETE "http://localhost:5000/api/users/cart/sell/67f01c2a88f7c7f2f6a1abcd" \
  -H "Authorization: Bearer <student_access_token>"
```

### Checkout order:

```bash
curl -X POST "http://localhost:5000/api/users/cart/checkout" \
  -H "Authorization: Bearer <student_access_token>" \
  -H "Content-Type: application/json"
```

### Clear entire cart:

```bash
curl -X DELETE "http://localhost:5000/api/users/cart" \
  -H "Authorization: Bearer <student_access_token>"
```
