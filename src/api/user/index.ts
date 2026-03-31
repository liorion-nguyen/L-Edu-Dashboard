import { Request } from "../request";

export const GetUsers = async () => {
  try {
    const res = await Request.get('/dashboard/users?page=1&limit=100');
    const users = res?.data ?? [];
    return users;
  } catch {
    return [];
  }
};
