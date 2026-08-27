# Employee Management System (MERN Stack)

A modern full-stack Employee Management System built with React, Vite, Node.js, Express, and MongoDB.

## Project Structure

```text
EmployeeMangmentSystem/
│
├── client/                     # Frontend Application (React + Vite)
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── assets/             # Images, SVGs, and fonts
│   │   ├── components/         # Reusable UI components
│   │   ├── context/            # React Context providers (Auth, State)
│   │   ├── hooks/              # Custom React hooks
│   │   ├── layouts/            # Page layouts (Navbar, Sidebar, Footer)
│   │   ├── pages/              # View pages/screens
│   │   ├── routes/             # Route definitions and guards
│   │   ├── services/           # API call services (Axios)
│   │   ├── App.jsx             # Root React component
│   │   ├── main.jsx            # React entry point
│   │   └── index.css           # Global stylesheet
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
│
├── server/                     # Backend API (Node.js + Express + MongoDB)
│   ├── config/                 # Configurations (e.g., db.js for MongoDB)
│   ├── controllers/            # Request handlers
│   ├── middleware/             # Express middlewares (auth, error handling)
│   ├── models/                 # Mongoose schemas (User, Employee)
│   ├── routes/                 # Express API routes
│   ├── services/               # Business logic layer
│   ├── utils/                  # Utility functions and helpers
│   ├── validators/             # Request payload validation schemas
│   ├── .env                    # Environment variables (PORT, MONGO_URI, etc.)
│   ├── .gitignore
│   ├── package.json
│   ├── package-lock.json
│   └── server.js               # Express application entry point
│
├── .gitignore                  # Root Git ignore rules
└── README.md                   # Project documentation
```

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [MongoDB](https://www.mongodb.com/) (Local instance or MongoDB Atlas)

---

### Backend Setup (`server/`)

1. Navigate to the `server` directory:
   ```bash
   cd server
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Ensure `.env` file exists with the following configuration:
   ```env
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   ```

4. Start the backend development server:
   ```bash
   npm run dev
   ```
   The backend server runs on `http://localhost:5000`.

---

### Frontend Setup (`client/`)

1. Navigate to the `client` directory:
   ```bash
   cd client
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   The Vite dev server will provide a local URL (typically `http://localhost:5173`).

---

## Tech Stack

- **Frontend**: React 19, Vite, Axios, React Router DOM
- **Backend**: Node.js, Express, Mongoose
- **Database**: MongoDB / MongoDB Atlas
- **Authentication & Security**: JSON Web Token (JWT), bcryptjs, CORS, cookie-parser
# emplyeeSystem
