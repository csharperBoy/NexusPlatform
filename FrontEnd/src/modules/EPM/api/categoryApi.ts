//src/modules/EPM/api/categoryApi.ts
import getAPI from "@/core/api/axiosClient";
import type {
  CategoryDto,
  CreateCategoryCommand,
  DeleteCategoryCommand,
  GetCategoryListQuery,
  GetCategorySelectionListQuery,
  UpdateCategoryCommand,
} from "../models";
import { TreeSelectionListDto } from "@/core/models/TreeSelectionListDto" ;
import { mockLoad, mockSave, mockDelay, mockUid } from "./_mockStorage";
import { BatchResultWithoutData } from "@/core/models/apiResults";

const API_MODULE = "epm";
const USE_MOCK = import.meta.env.VITE_epm_USE_MOCK === "true";
const MOCK_KEY = "mock:epm:Categories";

export const CategoryApi = {
  /* ─── دریافت لیست ─── */
  GetList: async (
      Request: GetCategoryListQuery
    ): Promise<CategoryDto[]> => {
      if (USE_MOCK) {
        await mockDelay(150);
        return mockLoad<CategoryDto[]>(MOCK_KEY, [])
          .slice(Request.skip || 0, (Request.skip || 0) + (Request.take || 100));
      }
      const api = getAPI(API_MODULE);
     
      const response = await api.get<CategoryDto[]>(
        `/api/epm/Category/GetList`,
        { params: Request, withCredentials: true },
      );
      return response.data;
    },

  /* ─── لیست انتخابی ─── */
  GetSelectionList: async (
      Request: GetCategorySelectionListQuery
    ): Promise<TreeSelectionListDto[]> => {
    if (USE_MOCK) {
      await mockDelay(150);
      return mockLoad<CategoryDto[]>(MOCK_KEY, []).map((a) => ({
        value: a.id,
        label: a.code,
        display: a.title,
        parentValue: a.parentId || "",
      }));
    }
    const api = getAPI(API_MODULE);
    const response = await api.get<TreeSelectionListDto[]>(
      "/api/epm/Category/GetSelectionList",
      { params: Request, withCredentials: true },
    );
    return response.data;
  },

  /* ─── ایجاد ─── */
  create: async (command: CreateCategoryCommand): Promise<string> => {
    if (USE_MOCK) {
      await mockDelay(300);
      const items = mockLoad<CategoryDto[]>(MOCK_KEY, []);
      const mockEntity: CategoryDto = {
        id: mockUid(),
        title: command.title,
        code: command.code,
        parentId: command.parentId ?? null,
        orderNum: command.orderNum,
        description: command.description,        
      };
      items.push(mockEntity);
      mockSave(MOCK_KEY, items);
      return mockEntity.id;
    }
    const api = getAPI(API_MODULE);
    const response = await api.post<string>(
      "/api/epm/Category/create", 
      command, 
      { withCredentials: true  }
    );
    return response.data;
  },
batchCreate: async (commands: CreateCategoryCommand[]): Promise<BatchResultWithoutData> => {
  if (USE_MOCK) {
    await mockDelay(300);
    const items = mockLoad<CategoryDto[]>(MOCK_KEY, []);
    commands.forEach((command) => {
      const mockEntity: CategoryDto = {
        id: mockUid(),
        title: command.title,
        code: command.code,
        parentId: command.parentId ?? null,
        orderNum: command.orderNum,
        description: command.description,
      };
      items.push(mockEntity);
    });
    mockSave(MOCK_KEY, items);
    return {
      succeeded: true,
    };
  }
  const api = getAPI(API_MODULE);
  const response = await api.post<BatchResultWithoutData>(
    "/api/epm/Category/batch",
    { commands: commands },
    { withCredentials: true }
  );
  return response.data;
},
  /* ─── ویرایش ─── */
  update: async (command: UpdateCategoryCommand): Promise<boolean> => {
    if (USE_MOCK) {
      await mockDelay(300);
      const items = mockLoad<CategoryDto[]>(MOCK_KEY, []);
      const idx = items.findIndex((a) => a.id === command.id);
      if (idx < 0) throw new Error("حساب پیدا نشد");
      items[idx] = {
        ...items[idx],
        title: command.title ?? items[idx].title,
        code: command.code ?? items[idx].code,
        parentId: command.parentId ?? items[idx].parentId,
        orderNum: command.orderNum ?? items[idx].orderNum,
        description: command.description ?? items[idx].description,
        id: items[idx].id,
      };
      mockSave(MOCK_KEY, items);
      return true;
    }
    const api = getAPI(API_MODULE);
    const response = await api.put<boolean>(
      `/api/epm/Category/${command.id}`,
      command,
      { withCredentials: true },
    );
    return response.data;
  },

batchUpdate: async (commands: UpdateCategoryCommand[]): Promise<BatchResultWithoutData> => {
  if (USE_MOCK) {
    await mockDelay(300);
    const items = mockLoad<CategoryDto[]>(MOCK_KEY, []);
    const errors: string[] = [];
    commands.forEach((data) => {
      const idx = items.findIndex((a) => a.id === data.id);
      if (idx < 0) {
        errors.push(`حساب با شناسه ${data.id} پیدا نشد`);
        return;
      }
      items[idx] = {
        ...items[idx],
        title: data.title ?? items[idx].title,
        code: data.code ?? items[idx].code,
        parentId: data.parentId ?? items[idx].parentId,
        orderNum: data.orderNum ?? items[idx].orderNum,
        description: data.description ?? items[idx].description,
        id: items[idx].id,
      };
    });
    mockSave(MOCK_KEY, items);
    return {
      succeeded: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }  
  const api = getAPI(API_MODULE);
    const response = await api.put<BatchResultWithoutData>(
      `/api/epm/Category/batch`,
      { commands: commands },
      { withCredentials: true }
    );
    return response.data; 
  },

  /* ─── حذف ─── */
  delete: async (command: DeleteCategoryCommand): Promise<boolean> => {
    if (USE_MOCK) {
      await mockDelay(200);
      const items = mockLoad<CategoryDto[]>(MOCK_KEY, []);
      mockSave(
        MOCK_KEY,
        items.filter((a) => a.id !== command.id ),
      );
      return true;
    }
    const api = getAPI(API_MODULE);
    const response = await api.post<boolean>(
      `/api/epm/Category/delete/${command.id}`,
      command,
      { withCredentials: true },
    );
    return response.data;
  },
batchDelete: async (commands: DeleteCategoryCommand[]): Promise<BatchResultWithoutData> => {
  if (USE_MOCK) {
    await mockDelay(200);
    const items = mockLoad<CategoryDto[]>(MOCK_KEY, []);
    const errors: string[] = [];
    commands.forEach((data) => {
      const idx = items.findIndex((a) => a.id === data.id);
      if (idx < 0) {
        errors.push(`حساب با شناسه ${data.id} پیدا نشد`);
        return;
      }
      items.splice(idx, 1);
    });
    mockSave(MOCK_KEY, items);
    return {
      succeeded: errors.length === 0,
      errors: errors.length > 0 ? errors : undefined,
    };
  }
  const api = getAPI(API_MODULE);
  const response = await api.post<BatchResultWithoutData>(
    "/api/epm/Category/delete/batch",
    {  commands: commands  },
    { withCredentials: true }
  );
  return response.data;
},
};
