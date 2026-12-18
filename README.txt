# AROMIQ — Frontend with Cart and Checkout

## Run on Windows
1. Extract this ZIP.
2. Open the extracted `AROMIQ_FIXED` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open the local URL Vite prints (usually http://localhost:5173).

## Pages
- Home
- Discover (select accords to find matching perfumes)
- Catalogue (search and filter)
- Cart (add, remove, and change quantities)
- Checkout (delivery form and COD, bKash, or Nagad selection)
- Order confirmation
- Sign in (demo form only)
- Admin (add/delete demo perfume records)

## Cart and order behaviour
- Cart contents are saved in the browser's localStorage.
- Orders are saved in the browser's localStorage only.
- Cash on Delivery is a front-end demonstration option.
- bKash and Nagad collect a sender number and transaction ID for manual checking. No payment is initiated or automatically verified. Replace the payment instructions with your actual merchant details only after setting up the account.
- No backend, shared database, customer account system, order dashboard, or payment gateway is connected yet. Orders placed in one browser/device are not sent to the store owner or visible on another device.

## Important
This remains a frontend demonstration. Sample perfume data is fictional/demo data. Admin changes are held in React state and reset when the page reloads. Do not use the demo sign-in form for real credentials.
