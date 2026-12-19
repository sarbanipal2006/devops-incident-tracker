# DevOps Incident Tracker

A full-stack web application where a team can report, assign and resolve DevOps incidents. It is built with the MERN stack (MongoDB, Express.js, React, Node.js) as part of the Frigga Cloud Software Developer Intern assignment.

## Live demo
- **App:** https://devops-incident-tracker-gamma.vercel.app
- **API:** https://devops-incident-tracker.onrender.com

The API runs on Render's free plan, so the first request after a period of inactivity can take up to a minute while the server wakes up.

Demo login: register a new user on the app. New users get the Developer role.

## Problem it solves
When a server or an application has a problem, teams often track it in chats and spreadsheets, and nobody knows who is handling what. This app gives the team one place to report an incident, set its severity, assign it to a developer, track its status, and see a history of every change.

## Features
- Register and login with JWT authentication and bcrypt password hashing
- Two roles: **Admin** and **Developer**
- Create incidents with a title, description and severity (Low, Medium, High, Critical)
- Status flow: Open, In Progress, Resolved
- Admin can edit, assign and delete any incident
- Developers see only incidents they created or that are assigned to them, and can update the status of assigned incidents
- Search by title, filter by status and severity, and pagination (10 per page)
- Activity history for every incident (who changed what, and when)
- Dashboard with total incidents, open incidents, unresolved critical incidents and average resolution time
- Input validation and error handling on the API and in the UI

## Technologies used
- **Frontend:** React (Vite), React Router, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas with Mongoose
- **Auth:** JSON Web Tokens, bcryptjs
- **Tools:** Git, GitHub, VS Code, Postman/PowerShell for API checks, Code0

## Architecture
```
client/                React app (Vite)
  src/
    api.js             Axios instance, adds the JWT token to every request
    App.jsx            Routes, header, logout
    pages/
      Auth.jsx         Login and register page
      Incidents.jsx    Dashboard, incident form, list, filters, history
server/
  server.js            Express app, MongoDB connection
  models/              User and Incident schemas
  routes/
    auth.js            POST /api/auth/register, /api/auth/login
    incidents.js       Incident CRUD, stats, users, search, filter, pagination
  middleware/
    auth.js            Verifies the JWT token
  makeAdmin.js         Script to promote a user to Admin
```

### API overview
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| GET | /api/incidents | Logged in (filtered by role) |
| POST | /api/incidents | Logged in |
| GET | /api/incidents/:id | Logged in (own or assigned, Admin sees all) |
| PUT | /api/incidents/:id | Admin (all fields), assigned Developer (status only) |
| DELETE | /api/incidents/:id | Admin only |
| GET | /api/incidents/stats | Logged in |
| GET | /api/incidents/users | Admin only |

## Setup and installation
### Requirements
- Node.js (LTS) and npm
- A free MongoDB Atlas cluster

### 1. Clone the repository
```
git clone https://github.com/sarbanipal2006/devops-incident-tracker.git
cd devops-incident-tracker
```

### 2. Backend
```
cd server
npm install
```
Create a `.env` file in the `server` folder (see `.env.example`):
```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

### 3. Frontend
```
cd ../client
npm install
```

## How to run
Start the backend (from the `server` folder):
```
node server.js
```
Start the frontend (from the `client` folder, in a new terminal):
```
npm run dev
```
Open http://localhost:5173.

### Create an Admin
Register a user in the app, then run this in the `server` folder:
```
node makeAdmin.js your-email@example.com
```
Log in again to get the Admin role.

## Screenshots
### Login
![Login](screenshots/login.jpeg)

### Dashboard
![Dashboard](screenshots/dashboard-part1.jpeg)
![Dashboard, continued](screenshots/dashboard-part2.jpeg)

### Incident history
![History](screenshots/history.jpeg)

### MongoDB connection
![MongoDB connected](screenshots/mongodb-connected.jpeg)

## AI development experience: how I used Code0
I used the Code0 (CodeZero) VS Code extension for four tasks. I did not accept its output blindly. For each task I checked the result myself, and twice I found that Code0 was wrong. The full log is in [code0-log.txt](code0-log.txt).

### 1. Understanding server.js
I asked Code0 to explain my Express server line by line. Code0 could not find the file in its workspace, so I pasted the code into the chat. I ran the server and opened http://localhost:5000 to confirm my understanding.

![Activity 1](screenshots/code0-1-explain-part1.jpeg)
![Activity 1, part 2](screenshots/code0-1-explain-part2.jpeg)
![Activity 1, part 3](screenshots/code0-1-explain-part3.jpeg)

### 2. Understanding a MongoDB connection error
I asked Code0 to explain `querySrv ECONNREFUSED`. It explained that the DNS lookup for the Atlas address was refused, which was not a password problem. I had already fixed it by setting the DNS servers to 8.8.8.8 and 1.1.1.1 in `server.js`, and then fixed a separate login error and a network access error in Atlas.

![Activity 2](screenshots/code0-2-dns-error.jpeg)

### 3. Review of the incident routes
Code0 listed three issues. I checked each against my code. The claim that assigned users could set any status was a **false positive**, because the schema restricts status with an enum, and the API rejected a "Hacked" status with HTTP 400. The page number limit was valid, and I capped it at 1000. The `/stats` memory usage is noted under limitations.

![Activity 3](screenshots/code0-3-review.jpeg)

### 4. Review of login and register
Code0 flagged a weak JWT secret, missing rate limiting, inconsistent email handling and email enumeration. The email finding was a **false positive**, because the User schema lowercases and trims emails, and registering `TEST@EXAMPLE.COM` returned "Email already registered". The rate limiting and email enumeration points are noted under limitations.

![Activity 4](screenshots/code0-4-auth-review.jpeg)
![Email test](screenshots/email-case-test.jpeg)

## Testing
Automated API tests: run `npm test` in the server folder (Jest and Supertest, 10 tests, using a separate test database called incidentdb_test, so real data is never touched).

![API tests passing](screenshots/api-tests-passed.jpeg)
I tested the main workflows manually through the app and with API calls:
- Register and login, including a duplicate email (409) and a wrong password (401)
- Role checks: a Developer cannot delete incidents or see other users' incidents
- Incident create, edit, assign, status change, delete
- Validation: an invalid status such as "Hacked" is rejected with HTTP 400
- Search, filters, pagination and activity history

## Known limitations
- No rate limiting on login and register
- The register endpoint reveals whether an email is already registered
- The JWT token is stored in `localStorage`
- The `/stats` endpoint loads all visible incidents into memory
- Automated tests cover the main auth and incident flows, but not the      React UI
- No email notifications or real-time updates
- No password reset