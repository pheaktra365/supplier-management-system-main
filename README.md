# SupplyDesk • Supplier management

Based on pheaktra365/supplier-management-system-main at 64dd51d. Node.js 24 and PostgreSQL. Sign in with a single administrator account. Sessions expire after eight hours or a server restart. Use a single instance.

## Windows

1. Extract into a fresh folder. Open the folder containing package.json in VS Code. Stop the previous server with Ctrl+C.
2. Copy your existing .env.local here. For a new installation copy .env.example to .env.local and supply the database password. Keep port 5433 for your existing supplier_management database.
3. Set ADMIN_USER=admin and ADMIN_PASSWORD to a unique random password of at least 16 characters. Use quotes around the password. Keep these values private. Never put credentials in .env.example or Git. Use different credentials for hosting.
4. Run npm ci and then npm run dev. Open http://127.0.0.1:5000 and sign in. Use the same host throughout. To change the admin password, update .env.local and restart Node.
5. Test Overview, Suppliers, Add supplier, edit, delete the test row, and Sign out. Opening /api/suppliers after signing out should return HTTP 401.

Overview aggregates the whole table. Directory, search, filters and CSV export cover the latest 50 IDs. The PostgreSQL bootstrap creates a missing suppliers table in an existing database without dropping existing rows. It replaces the old MySQL script. No private supplier data is bundled.

## Deploy a demo on Render

1. Copy the updated source into a branch of your original Git repository. Keep your local .env.local private. Check git status and git diff --cached before committing. Push the branch containing render.yaml.
2. On https://dashboard.render.com choose New → Blueprint. Connect the repository and select that branch. Review the web and PostgreSQL services. Render generates ADMIN_PASSWORD. After deployment, open the web service's Environment page to reveal it privately. Sign in as admin. Automatic web deploys are disabled. Deploy reviewed changes manually. Check pricing and the availability of both free plans before applying.
3. The service uses the database internal URL, a secure cookie and Render's HTTPS proxy. Verify /health returns OK and the root opens sign-in. Test with fictional data. The hosted database starts empty. Free Render Postgres expires after 30 days. Back up before expiry. See https://render.com/docs/free .
4. This is a single-admin demo. For long-term use choose durable database hosting, backups and a least-privileged database account. Never expose your laptop database port to the internet.
