import { Request } from "../request";
import { localStorageConfig } from "@/config";

export const checkLogin = async () => {
  if (typeof window === 'undefined') {
    return false;
  }
  const accessToken = localStorage.getItem(localStorageConfig.accessToken);
  if (!accessToken) {
    return false;
  }
  try {
    const res = await Request.get('/users');
    const user = res?.data;
    if (user) {
      return user;
    }
    return false;
  } catch {
    return false;
  }
};
