import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api.js";

// One place that knows who is logged in. Any component can ask: const { user } = useAuth();
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = nobody is logged in
  const [registered, setRegistered] = useState([]); // ids of events this user registered for
  const [saved, setSaved] = useState([]); // ids of events this user saved
  const [ready, setReady] = useState(false); // false while we check a stored login

  const apply = (data) => {
    setUser(data.user);
    setRegistered(data.registered);
    setSaved(data.saved);
  };

  // when the site opens, check whether the stored token is still valid
  useEffect(() => {
    if (!getToken()) {
      setReady(true);
      return;
    }
    api.me().then(apply).catch(() => setToken(null)).finally(() => setReady(true));
  }, []);

  const finish = (data) => {
    setToken(data.token);
    apply(data);
    return data.user;
  };

  const login = async (email, password) => finish(await api.login({ email, password }));
  const signup = async (form) => finish(await api.register(form));

  const logout = () => {
    setToken(null);
    setUser(null);
    setRegistered([]);
    setSaved([]);
  };

  const toggleRegister = async (id) => apply(registered.includes(id) ? await api.cancelRegistration(id) : await api.registerForEvent(id));
  const toggleSave = async (id) => apply(saved.includes(id) ? await api.unsaveEvent(id) : await api.saveEvent(id));

  return (
    <AuthContext.Provider value={{ user, ready, registered, saved, login, signup, logout, toggleRegister, toggleSave }}>
      {children}
    </AuthContext.Provider>
  );
}