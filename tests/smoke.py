"""Run with python -m tests.smoke and Node Playwright available."""

import subprocess
import threading
from unittest.mock import patch

from werkzeug.serving import make_server

from tests.test_app import TripTests, app


def main():
    case = TripTests()
    case.setUp()
    server = make_server("127.0.0.1", 5088, app)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with patch(
            "src.routes.road",
            side_effect=lambda spec: {"km": 10, "seconds": 120, "path": spec["points"]},
        ):
            case.legs[1]["endEvent"] = "SE005"
            case.legs[2]["startEvent"] = "SE001"
            case.call("save", trip=case.a, legs=case.legs)
            subprocess.run(["node", "tests/browser.cjs"], check=True, timeout=60)
    finally:
        server.shutdown()
        server.server_close()
        case.doCleanups()


if __name__ == "__main__":
    main()
