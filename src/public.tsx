import { StaticRouter } from "react-router-dom";
import { renderToString } from "react-dom/server";
import Login from "./pages/LoginPage";
import Register from "./pages/RegisterPage";
import { AuthProvider } from "./context/AuthContext";
export { metadata, routes, origin } from "./metadata";
export function render(path: string) {
  if (!["/login", "/register"].includes(path)) throw Error("Only public pages can be prerendered");
  return renderToString(
    <StaticRouter location={path}>
      <AuthProvider>{path === "/login" ? <Login /> : <Register />}</AuthProvider>
    </StaticRouter>,
  );
}
