import { Request } from "../request";

/** Lấy danh sách khóa học (cho dropdown) */
export const GetCourses = async (
  page = 1,
  limit = 100,
  search = "",
  filters?: {
    categoryId?: string;
    status?: string;
    instructorId?: string;
    hasPendingRegistration?: boolean;
    studentId?: string;
  }
) => {
  try {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set("search", search);
    if (filters?.categoryId) params.set("categoryId", filters.categoryId);
    if (filters?.status) params.set("status", filters.status);
    if (filters?.instructorId) params.set("instructorId", filters.instructorId);
    if (filters?.hasPendingRegistration === true) params.set("hasPendingRegistration", "true");
    if (filters?.studentId) params.set("studentId", filters.studentId);
    const res = await Request.get(`/dashboard/courses?${params}`);
    const list = res?.data ?? [];
    return { list, total: res?.pagination?.total ?? list.length, pagination: res?.pagination };
  } catch {
    return { list: [], total: 0, pagination: null };
  }
};

/** Lấy danh sách session (bài học) theo courseId */
export const GetSessions = async (
  page = 1,
  limit = 100,
  options:
    | string
    | {
        search?: string;
        courseId?: string;
        instructorId?: string;
        type?: string;
        status?: string;
        sortBy?: string;
        sortOrder?: "asc" | "desc" | string;
      } = ""
) => {
  try {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    const opts = typeof options === "string" ? { search: options } : options ?? {};
    if (opts.search) params.set("search", opts.search);
    if (opts.courseId) params.set("courseId", opts.courseId);
    if (opts.instructorId) params.set("instructorId", opts.instructorId);
    if (opts.type) params.set("type", opts.type);
    if (opts.status) params.set("status", opts.status);
    if (opts.sortBy) params.set("sortBy", opts.sortBy);
    if (opts.sortOrder) params.set("sortOrder", String(opts.sortOrder));
    const res = await Request.get(`/dashboard/sessions?${params}`);
    const list = res?.sessions ?? res?.data ?? [];
    return { list, total: res?.total ?? list.length };
  } catch {
    return { list: [], total: 0 };
  }
};

/** Lấy danh sách lớp (classes) */
export const getClasses = async (params?: {
  page?: number;
  limit?: number;
  search?: string;
  courseId?: string;
  status?: string;
}) => {
  try {
    const q = new URLSearchParams();
    if (params?.page) q.set("page", String(params.page));
    if (params?.limit) q.set("limit", String(params.limit));
    if (params?.search) q.set("search", params.search);
    if (params?.courseId) q.set("courseId", params.courseId);
    if (params?.status) q.set("status", params.status);
    const res = await Request.get(`/dashboard/classes?${q}`);
    const list = res?.data ?? [];
    return {
      list,
      total: res?.pagination?.total ?? list.length,
      pagination: res?.pagination,
    };
  } catch {
    return { list: [], total: 0, pagination: null };
  }
};

/** Lấy chi tiết một lớp */
export const getClass = async (id: string) => {
  try {
    const res = await Request.get(`/dashboard/classes/${id}`);
    return res?.data ?? null;
  } catch {
    return null;
  }
};

/** Tạo lớp mới */
export const createClass = async (body: {
  name: string;
  courseId: string;
  teacherId?: string | null;
  studentIds?: string[];
  status?: string;
}) => {
  const res = await Request.post("/dashboard/classes", body);
  return res?.data ?? res;
};

/** Cập nhật lớp */
export const updateClass = async (
  id: string,
  body: {
    name?: string;
    teacherId?: string | null;
    studentIds?: string[];
    status?: string;
    scheduleFrequency?: string;
    totalSessions?: number;
    scheduleSlots?: Array<{ date: string; timeStart: string; timeEnd: string; teacherId?: string | null; mentorId?: string | null }>;
    enrollments?: Array<{ userId: string; enrolledAt?: string }>;
  }
) => {
  const res = await Request.patch(`/dashboard/classes/${id}`, body);
  return res?.data ?? res;
};

/** Xóa lớp */
export const deleteClass = async (id: string) => {
  await Request.delete(`/dashboard/classes/${id}`);
};

/** Danh sách buổi học (sessions) của lớp */
export const getClassSessions = async (classId: string) => {
  try {
    const res = await Request.get(`/dashboard/classes/${classId}/sessions`);
    return res?.data ?? [];
  } catch {
    return [];
  }
};

/** Danh sách điểm danh theo lớp */
export const getClassAttendances = async (classId: string) => {
  try {
    const res = await Request.get(`/dashboard/classes/${classId}/attendances`);
    return res?.data ?? [];
  } catch {
    return [];
  }
};

/** Điểm danh một buổi */
export const getClassAttendance = async (classId: string, sessionId: string) => {
  try {
    const res = await Request.get(`/dashboard/classes/${classId}/attendances/${sessionId}`);
    return res?.data ?? { records: [] };
  } catch {
    return { records: [] };
  }
};

/** Cập nhật điểm danh một buổi */
export const updateClassAttendance = async (
  classId: string,
  sessionId: string,
  records: { userId: string; status: "PRESENT" | "ABSENT" | "LATE" | "EXCUSED" | "NOT_MARKED" }[]
) => {
  const res = await Request.put(`/dashboard/classes/${classId}/attendances/${sessionId}`, {
    records,
  });
  return res?.data ?? res;
};

/** Lấy nhận xét buổi học (nội dung buổi, BT về nhà, nhận xét từng HS) */
export const getSessionNote = async (classId: string, sessionId: string) => {
  try {
    const res = await Request.get(`/dashboard/classes/${classId}/notes/${sessionId}`);
    return res?.data ?? { sessionContent: "", homework: "", studentComments: [] };
  } catch {
    return { sessionContent: "", homework: "", studentComments: [] };
  }
};

/** Cập nhật nhận xét buổi học (học sinh vắng không được nhận xét - backend sẽ lọc) */
export const updateSessionNote = async (
  classId: string,
  sessionId: string,
  body: { sessionContent?: string; homework?: string; studentComments?: { userId: string; comment: string }[] }
) => {
  const res = await Request.put(`/dashboard/classes/${classId}/notes/${sessionId}`, body);
  return res?.data ?? res;
};

/** @deprecated Dùng GetSessions cho bài học, getClasses cho lớp */
export const GetClass = async () => {
  const { list } = await GetSessions(1, 100);
  return list;
};

export const GetPeopleClass = async () => {
  const { list } = await GetSessions(1, 100);
  return list;
};
