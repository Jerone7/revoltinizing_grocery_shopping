# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Razorpay Test Mode Setup

This project integrates Razorpay checkout for payments. The frontend no longer stores the
publishable key in its own environment; the key is sent by the backend when an order is
created. You still need to configure your keys on the server side.

1. In `server/.env` add the test credentials:
   ```env
   RAZORPAY_KEY_ID=rzp_test_<your_test_key_here>
   RAZORPAY_KEY_SECRET=<your_test_secret_here>
   ```
2. Restart the backend so the new values are loaded. The frontend (`npm run dev`)
   can remain running since it fetches the key dynamically.
3. The UI will automatically receive the correct key; no changes are required on the
   client side.

For production switch to your live key and secret and redeploy the server.

---

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
