# Book API Frontend Guide

This guide explains how to call book APIs from frontend, what payload to pass, and how PUT update works.

## Base URL

- http://localhost:5000/api/books

All routes in this module are protected by auth middleware.
Send token in header:

- Authorization: Bearer <access_token>

## Endpoints

- POST /api/books
- GET /api/books
- GET /api/books/hierarchy
- GET /api/books/:id
- PUT /api/books/:id
- DELETE /api/books/:id

## 1) Create Book (POST)

Endpoint:

- POST /api/books

Content-Type:

- multipart/form-data

Why multipart?

- API supports image upload using field name coverImage.
- academicDistribution can be sent as JSON string in form-data.

### Required fields

- title (string)
- author (string)
- publisherId (Mongo ObjectId string)
- academicDistribution (array)

### Optional fields

- publisherName (string)
- isbn (string: ISBN-10 or ISBN-13; hyphen/space allowed, server normalizes)
- bookType (Old Book or New Book)
- tradeInEnabled (boolean)
- buybackPercentage (integer 0-100)
- language (string)
- edition (string)
- originalPrice (integer >= 0)
- sellingPrice (integer >= 0 and <= originalPrice)
- stock (integer >= 0)
- coverImage (file)

### academicDistribution format

Use array of objects:

[
  {
    "branchId": "67f01c2a88f7c7f2f6a1abcd",
    "semesters": [1, 2, 3]
  }
]

Notes:

- branchId must exist.
- Semester values must fit branch duration.

### Frontend fetch example (POST)

```javascript
const formData = new FormData();
formData.append('title', 'Engineering Mathematics');
formData.append('author', 'B.S. Grewal');
formData.append('publisherId', '67f01c2a88f7c7f2f6a1aaaa');
formData.append('publisherName', 'Khanna Publishers');
formData.append('isbn', '9788121900001');
formData.append('bookType', 'New Book');
formData.append('tradeInEnabled', 'false');
formData.append('buybackPercentage', '0');
formData.append('language', 'English');
formData.append('edition', '5th');
formData.append('originalPrice', '699');
formData.append('sellingPrice', '499');
formData.append('stock', '50');
formData.append(
  'academicDistribution',
  JSON.stringify([
    { branchId: '67f01c2a88f7c7f2f6a1abcd', semesters: [1, 2] },
    { branchId: '67f01c2a88f7c7f2f6a1abce', semesters: [3, 4] }
  ])
);

if (fileInput.files[0]) {
  formData.append('coverImage', fileInput.files[0]);
}

const res = await fetch('http://localhost:5000/api/books', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`
  },
  body: formData
});

const data = await res.json();
console.log(data);
```

## 2) Update Book (PUT)

Endpoint:

- PUT /api/books/:id

Content-Type:

- multipart/form-data (recommended; supports coverImage update)

PUT is partial update in this API. Send only fields you want to change.

### Common update payload fields

- title
- author
- publisherId
- publisherName
- isbn
- bookType
- language
- edition
- originalPrice
- sellingPrice
- stock
- academicDistribution
- coverImage

### Frontend fetch example (PUT)

```javascript
const bookId = '67f0aa11bb22cc33dd44ee55';

const formData = new FormData();
formData.append('sellingPrice', '450');
formData.append('stock', '42');
formData.append(
  'academicDistribution',
  JSON.stringify([
    { branchId: '67f01c2a88f7c7f2f6a1abcd', semesters: [1, 2, 3] }
  ])
);

if (newCoverFile) {
  formData.append('coverImage', newCoverFile);
}

const res = await fetch(`http://localhost:5000/api/books/${bookId}`, {
  method: 'PUT',
  headers: {
    Authorization: `Bearer ${token}`
  },
  body: formData
});

const data = await res.json();
console.log(data);
```

## 3) Get Books With Filters (GET)

Endpoint:

- GET /api/books

Query params supported:

- search
- status (Active or Inactive)
- bookType
- minPrice
- maxPrice
- page
- limit

Pagination behavior:

- If both page and limit are passed, paginated response is returned.
- If page/limit are not passed, all matching books are returned.

Example:

- /api/books?search=math&bookType=New%20Book&minPrice=100&maxPrice=500&page=1&limit=10

## 4) Get Book By ID (GET)

- GET /api/books/:id

## 5) Delete Book (DELETE)

- DELETE /api/books/:id

## Validation Summary

- title, author, publisherId are required in POST.
- academicDistribution is required in POST.
- originalPrice, sellingPrice, stock must be integers.
- sellingPrice cannot be greater than originalPrice.
- ISBN must be valid ISBN-10/13 if sent.

## Common Frontend Errors

1. Unauthorized: No token provided
- Check Authorization header format: Bearer <token>

2. Academic distribution must be valid JSON
- In multipart/form-data, send academicDistribution as JSON.stringify(array)

3. Selling price cannot be greater than original price
- Ensure sellingPrice <= originalPrice

4. Invalid branchId / semester exceeds duration
- Use valid branch ids and semester values based on branch duration
