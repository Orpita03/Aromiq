AROMIQ FRONTEND ADMIN LOGIN (DEMO)
==================================

Admin demo credentials:
Email: admin@aromiq.com
Password: AromiqAdmin@2026

How to run:
1. Open a terminal in this project folder.
2. Run: npm install
3. Run: npm run dev
4. Open the local URL shown by Vite.
5. Select "Admin sign in" and use the credentials above.

What changed:
- The Admin navigation link is hidden unless an admin session is active.
- /admin displays Access denied unless the current browser has an admin session.
- The login form checks the demo admin credentials.
- Successful login stores an admin session in localStorage.
- Sign out clears the session.
- Customers can still browse, discover, add to cart and checkout without admin access.

IMPORTANT SECURITY LIMITATION:
This is FRONTEND-ONLY DEMO AUTHENTICATION. The credentials are visible in the
JavaScript source and browser storage can be modified by users. It is NOT secure
for a public/live website. Before deployment, move authentication to a backend:
store hashed passwords in a database, issue a signed HttpOnly Secure cookie (or
otherwise securely managed token), and protect every admin API endpoint on the
server with authentication and role checks. Never rely on React route checks or
localStorage role values to secure real admin data/actions.

CUSTOMER ACCOUNTS (FRONTEND DEMO)
- Customers can create an account at /signup.
- Existing customers can sign in at /customer-login.
- Customer profile records are saved in this browser's localStorage under aromiq_customers.
- A signed-in customer's name, email, phone, and delivery address are prefilled at checkout.
- Customer accounts cannot access /admin. The admin sign-in remains separate at /login.
- IMPORTANT: This is browser-only demo storage. Data is not shared between devices or users and passwords are not safely protected in a frontend-only app. Before public deployment, move registration/login to a Node.js backend, hash passwords with bcrypt, and store customer records in a database. Protect all admin API endpoints server-side.
