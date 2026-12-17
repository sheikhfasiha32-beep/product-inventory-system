# Product Inventory Management System

## Project Overview

The Product Inventory Management System is a web-based application designed to manage product records and inventory efficiently. It provides an admin login system and a dashboard where authorized users can add, view, update, delete, search, and manage products.

The system is developed using HTML, Bootstrap 5, jQuery, DataTables, Node.js serverless functions, and Neon PostgreSQL.

## Developer Information

- **Developer:** Fasiha Nadeem
- **Program:** BS Computer Science
- **University:** Qarshi University
- **Project:** Product Inventory Management System

## Main Features

- Secure admin login and logout.
- Product inventory dashboard.
- Add new products.
- View product details.
- Edit existing products.
- Delete products with confirmation.
- Upload product images.
- Product search and filtering.
- Sorting and pagination.
- Inventory summary cards.
- CSV export.
- Print inventory records.
- Dark mode.
- Secure session management.

## Technologies Used

### Frontend
- HTML5
- Bootstrap 5
- jQuery
- jQuery DataTables
- JavaScript

### Backend
- Node.js
- Vercel Serverless Functions

### Database
- Neon PostgreSQL

### Security
- bcryptjs password hashing
- JWT-based sessions
- HttpOnly cookies
- Parameterized SQL queries
- Server-side validation

## Project Structure

```text
product-inventory-system/
│
├── public/
│   ├── index.html
│   ├── login.html
│   │
│   ├── js/
│   │   ├── app.js
│   │   └── login.js
│   │
│   └── libraries/
│       ├── bootstrap/
│       ├── jquery/
│       └── datatables/
│
├── api/
│   ├── login.js
│   ├── logout.js
│   ├── products.js
│   └── product.js
│
├── package.json
├── vercel.json
├── .env
├── .gitignore
└── README.md
```

## Installation and Setup

1. Install Node.js and npm.
2. Open the project folder in Visual Studio Code.
3. Install project dependencies using:

```bash
npm install
```

4. Configure the environment variables in the `.env` file:

```env
DATABASE_URL=your_neon_database_url
SESSION_SECRET=your_secure_random_secret
```

5. Configure the Neon PostgreSQL database.
6. Create an administrator account securely.
7. Run the application using the appropriate local development environment.

## Database

The application uses Neon PostgreSQL to store:

- Administrator accounts.
- Product names and SKUs.
- Product categories and brands.
- Supplier information.
- Purchase and selling prices.
- Product quantities and statuses.
- Product descriptions and images.

## Security

- Passwords are stored as bcrypt hashes.
- Admin access requires authentication.
- API routes verify the user's session.
- Session cookies use HttpOnly and Secure attributes.
- Database queries use parameterized SQL.
- Environment secrets are not committed to GitHub.
- Public administrator registration is not available.

## Deployment

The application is designed for deployment using Vercel with Neon PostgreSQL as its database.

Environment variables must be configured in the Vercel project settings before deployment.

## Project Status

Development and testing are in progress.

