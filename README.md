# TradePro

TradePro is a trading dashboard project built around one practical goal: keep the important parts of a trading workflow in one place.

The project brings together a web interface, a Python API backend and live data updates. The idea is to make it easier to connect to a supported broker, monitor market information and manage automated or manual trading activity without constantly switching between screens.

> **Project status:** This README describes the project direction and the architecture discussed during development. Some setup details and feature availability still need to be checked against the current source code before being treated as final.

## What TradePro is about

TradePro is being developed as a broker-connected trading application with a dashboard for monitoring and managing trades.

The planned workflow is straightforward:

1. Sign in to the application.
2. Select the broker you want to use.
3. Complete the broker authentication step when required.
4. Open the dashboard and monitor live information.
5. Configure the trading settings and use the available automatic or manual workflow.

The exact actions available depend on the current backend and broker integration.

## Main areas

### Broker login

The login flow is designed around an existing user account rather than public self-registration. The interface includes broker selection, with Angel One and Upstox being the broker integrations discussed for the project.

Upstox authentication may require an additional access-token step, depending on the login flow configured in the application.

### Trading dashboard

The dashboard is intended to bring key account and trading information together, including:

- User and account information
- Available balance
- Live spot price information
- Active automatic and manual positions
- Profit and loss information
- Trading configuration

### Automatic and manual trading

TradePro is being developed with separate automatic and manual trading workflows.

The automatic workflow uses configurable strategy values, such as target delta and adjustment settings. The manual area is intended for managing positions directly.

Actual order execution, supported order types and available controls depend on the connected broker and the backend implementation.

### Live updates

The frontend is designed to receive frequently changing dashboard information from the backend through WebSocket communication. This avoids relying on repeated page refreshes for every live update.

The backend also exposes HTTP APIs for operations that use request-and-response communication.

## Technology

| Part | Technology |
| --- | --- |
| Frontend | React |
| Backend | Python, FastAPI |
| API communication | HTTP APIs |
| Live communication | WebSocket |
| Broker integrations | Angel One and Upstox (as configured) |

The exact package versions and supporting libraries should be taken from the dependency files in the repository.

## How the application is organised

At a high level, the application follows this structure:

```text
TradePro
│
├── Frontend/       # React application and user interface
│
└── Backend         # FastAPI services and broker communication
                    # (backend location may be maintained separately)
```

The frontend handles the screens, user interaction and presentation of live data. The FastAPI backend handles application requests and communication with the broker-side services. WebSocket messages are used to keep live dashboard information in sync.

This is a logical overview, not a verified listing of every directory in the repository.

## Running the project

### Frontend

The repository currently exposes a `Frontend` directory. From a terminal:

```bash
git clone https://github.com/heetdudani/Tradepro.git
cd Tradepro/Frontend
```

Install the frontend dependencies:

```bash
npm install
```

Start the development server using the script defined in `package.json`. For projects that define the usual Vite development script, the command is:

```bash
npm run dev
```

If that command is not available, check the `scripts` section of `Frontend/package.json` and use the script provided there.

### Backend

The FastAPI backend is run separately from the frontend. Start it using the Python environment and application entry point configured in your backend project.

For example, a typical FastAPI development command looks like this:

```bash
uvicorn <module>:<app> --host 0.0.0.0 --port 8000 --reload
```

Replace `<module>:<app>` with the actual import path used by your backend. The command above is a template, not a confirmed TradePro entry point.

### Configuration

Before running the application, check the frontend and backend configuration for:

- The API base URL
- The WebSocket URL
- Broker credentials and callback settings
- Any required access-token configuration
- Backend host and port settings

Keep credentials, access tokens and other secrets in environment variables or another appropriate secret store. Do not commit them to Git.

## Important notes

- Broker authentication and order execution require valid broker access and the permissions configured for the account.
- Live market data depends on the relevant broker/API connection being available.
- Keep API credentials and access tokens private.
- Test changes with a broker-supported test or paper environment where available before relying on them for live trading.
- Trading involves financial risk. TradePro is a software project, not investment advice or a guarantee of trading results.

## Development

TradePro is an actively developed project. The structure, broker support and dashboard features may change as development continues.

If you are exploring the code, start with the frontend entry point and its API/WebSocket configuration, then follow the requests into the FastAPI backend. That is the easiest way to understand how a dashboard action becomes a backend operation and how updated data returns to the interface.

## Feedback

Found something that could be improved, or have an idea for the project? Feel free to open an issue or contribute through a pull request.

---

**Repository:** [github.com/heetdudani/Tradepro](https://github.com/heetdudani/Tradepro)
