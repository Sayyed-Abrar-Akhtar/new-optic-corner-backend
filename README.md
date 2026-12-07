# New Optic Corner - Backend API

This repository forms the **Backend API** layer for the **New Optic Corner** optical shop project. It is built using **Next.js 15+ (Next.js 16)** with Route Handlers, TypeScript, and **MongoDB/Mongoose** as the data layer.

It is engineered to run fully independently, with fallback local mock behaviors and dynamic CORS configurations, enabling seamless testing and integration with any frontend.

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18.x or above, v22.x recommended)
- **MongoDB** (running locally or a remote cluster URI)

### 2. Environment Setup
Create a `.env` file in the root of the project by copying the example environment file:
```bash
cp .env.example .env
```
Ensure `MONGODB_URI` points to a running MongoDB instance (e.g., `mongodb://localhost:27017/newopticcorner` for local development).

### 3. Installation
Install the project dependencies:
```bash
npm install
```

### 4. Database Seeding
Populate realistic sample products (glasses, sunglasses, lenses) and orders into your local MongoDB:
```bash
npm run seed
```
This drops any existing data in the `Product` and `Order` collections and inserts fresh, rich mock data.

### 5. Start the Development Server
Run the local server on port `3001` (configured default in `package.json`):
```bash
npm run dev
```

---

## 🛣️ API Surface & Routing Reference

### 1. Products Endpoint

#### **GET /api/products**
- **Description**: Returns all seeded database products merged with fallback mock products.
- **Request Body**: None
- **CURL Command**:
  ```bash
  curl -X GET http://localhost:3001/api/products
  ```
- **Expected Response (Sample)**:
  ```json
  {
    "products": [
      {
        "id": "64efc12a76ef13c92849b291",
        "name": "Polarized Retro Aviators",
        "category": "sunglasses",
        "price": 1200,
        "tag": "popular",
        "image": "https://images.unsplash.com/...jpg",
        "desc": "Classic metal frame sunglasses with 100% polarized UV protection...",
        "shape": "aviator"
      },
      ...
    ]
  }
  ```

#### **POST /api/products**
- **Description**: Creates a new product frame in the inventory database.
- **Request Body**:
  ```json
  {
    "name": "LiteTech Professional Bluecut",
    "category": "bluecut",
    "price": 950,
    "desc": "Invisible blue light blocking lenses in flexible TR90 frames.",
    "tag": "popular",
    "image": "https://images.unsplash.com/...jpg",
    "shape": "round"
  }
  ```
- **CURL Command**:
  ```bash
  curl -X POST http://localhost:3001/api/products \
    -H "Content-Type: application/json" \
    -d '{"name": "LiteTech Professional Bluecut", "category": "bluecut", "price": 950, "desc": "Invisible blue light blocking lenses in flexible TR90 frames.", "shape": "round"}'
  ```
- **Expected Response (Sample)**:
  ```json
  {
    "success": true,
    "product": {
      "id": "67b9fe7c91c019d8540b6e92",
      "name": "LiteTech Professional Bluecut",
      "category": "bluecut",
      "price": 950
    }
  }
  ```

#### **DELETE /api/products/[id]**
- **Description**: Deletes a product by its Mongoose ID from the database inventory.
- **Request Body**: None
- **CURL Command** (replace `<PRODUCT_ID>` with a real ID from GET /api/products):
  ```bash
  curl -X DELETE http://localhost:3001/api/products/<PRODUCT_ID>
  ```
- **Expected Response (Sample)**:
  ```json
  {
    "success": true,
    "message": "Product frame deleted successfully from database inventory."
  }
  ```

---

### 2. Orders Endpoint

#### **GET /api/orders**
- **Description**: Lists all active database orders merged with fallback mock orders.
- **Request Body**: None
- **CURL Command**:
  ```bash
  curl -X GET http://localhost:3001/api/orders
  ```
- **Expected Response (Sample)**:
  ```json
  {
    "orders": [
      {
        "id": "67b9fe7c91c019d8540b6e95",
        "orderId": "NOC-102934",
        "customerName": "Rajesh Hamal",
        "customerPhone": "+977 9851023456",
        "deliveryAddress": "Baneshwor, Kathmandu",
        "prescriptionMethod": "manual",
        "manualValues": {
          "odSph": "-2.25",
          "odCyl": "-0.75",
          "odAxis": "170",
          "pd": "64mm"
        },
        "cartItems": [
          {
            "id": "67b9fe7c91c019d8540b6e90",
            "name": "Titanium Round Frame",
            "price": 1500,
            "quantity": 1
          }
        ],
        "status": "pending"
      }
    ]
  }
  ```

#### **POST /api/orders**
- **Description**: Places a new order. For `"manual"` or `"none"` prescription methods, the `prescriptionFileUrl` parameter is optional. If `"upload"` is specified, it is mandatory.
- **CURL Command**:
  ```bash
  curl -X POST http://localhost:3001/api/orders \
    -H "Content-Type: application/json" \
    -d '{
      "customerName": "Hari Bahadur",
      "customerPhone": "+977 9841123456",
      "deliveryAddress": "Koteshwor, Kathmandu",
      "prescriptionMethod": "none",
      "cartItems": [
        {
          "id": "67b9fe7c91c019d8540b6e90",
          "name": "Titanium Round Frame",
          "price": 1500,
          "quantity": 1
        }
      ],
      "additionalNotes": "Please deliver ASAP."
    }'
  ```
- **Expected Response (Sample)**:
  ```json
  {
    "success": true,
    "order": {
      "id": "67b9fe7d91c019d8540b6ea0",
      "orderId": "NOC-482091",
      "customerName": "Hari Bahadur",
      "customerPhone": "+977 9841123456",
      "deliveryAddress": "Koteshwor, Kathmandu",
      "prescriptionMethod": "none",
      "cartItems": [ ... ],
      "status": "pending",
      "createdAt": "2026-02-22T14:30:00.000Z"
    }
  }
  ```

---

### 3. Media Upload Endpoint

#### **POST /api/upload**
- **Description**: Uploads prescription files or product frame images. Uses Cloudinary under the hood. Cloudinary credentials are required; uploads fail closed if they are not configured. Prescription files are stored as authenticated assets and are delivered through short-lived signed URLs after admin authorization.
- **Request Body**: `multipart/form-data` with a `file` field.
- **CURL Command**:
  ```bash
  # Create a dummy test file
  echo "test file contents" > test.jpg

  # Hit upload endpoint
  curl -X POST http://localhost:3001/api/upload \
    -F "file=@test.jpg"

  # Clean up test file
  rm test.jpg
  ```
- **Expected Response (Sample)**:
  ```json
  {
    "success": true,
    "url": "https://res.cloudinary.com/new-optic-corner-abdul/image/upload/mocked-upload-1700000000.jpg",
    "publicId": "mocked-1700000000"
  }
  ```

---

## 🔒 CORS & Security
- **Dynamic CORS Integration**: Fully supports CORS requests originating from any frontend on `http://localhost:3000` or `http://localhost:3001` in development.
- **Production URL**: To restrict CORS to your production client URL, define the `ALLOWED_ORIGIN` environment variable in your production environment (e.g., `ALLOWED_ORIGIN=https://my-production-shop.com`).
