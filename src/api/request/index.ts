import apiClient from '@/services/api';

export class Request {
  static async get(param: string) {
    const res = await apiClient.get(param);
    return res.data;
  }

  static async post(param: string, data: any) {
    try {
      const res = await apiClient.post(param, data);
      return res.data;
    } catch (error) {
      throw error;
    }
  }

  static async put(param: string, data: any) {
    try {
      const res = await apiClient.put(param, data);
      return res.data;
    } catch (error) {
      throw error;
    }
  }

  static async patch(param: string, data: any) {
    try {
      const res = await apiClient.patch(param, data);
      return res.data;
    } catch (error) {
      throw error;
    }
  }

  static async delete(param: string) {
    try {
      const res = await apiClient.delete(param);
      return res.data;
    } catch (error) {
      throw error;
    }
  }
}
