/**
 * AuthContext - keeps track of who is logged in
 * store token in localStorage so user stays logged in after page refresh
 */

import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // store token in localStorage so user stays logged in
  const [token, setToken] = useState(localStorage.getItem("chatwave_token"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      try {
        // decode the jwt to get user info (no library needed, just base64)
        const payload = JSON.parse(atob(token.split(".")[1]));

        // check if token is expired
        if (payload.exp * 1000 < Date.now()) {
          logout();
        } else {
          setUser({
            id: payload.sub,
            name: payload.name,
            role: payload.role,
            college_name: payload.college_name,
            department: payload.department,
            college_id: payload.college_id,
          });
          // leaving this in so we can see who logged in during testing
          console.log("user logged in:", payload.role);
        }
      } catch {
        // token is invalid somehow, just log them out
        logout();
      }
    }
    setLoading(false);
  }, [token]);

  const login = (tokenData) => {
    // store token in localStorage so user stays logged in
    localStorage.setItem("chatwave_token", tokenData.access_token);
    setToken(tokenData.access_token);
  };

  const logout = () => {
    // clear everything on logout
    localStorage.removeItem("chatwave_token");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
