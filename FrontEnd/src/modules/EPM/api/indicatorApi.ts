//src/modules/EPM/api/indicatorApi.ts
import getAPI from "@/core/api/axiosClient";
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  DeleteIndicatorCommand,
  GetIndicatorListQuery,
  GetIndicatorSelectionListQuery,
  UpdateIndicatorCommand,
} from "../models";
import { SelectionListDto } from "@/core/models/SelectionListDto" ;
import { mockLoad, mockSave, mockDelay, mockUid } from "./_mockStorage";
import { BatchResultWithoutData } from "@/core/models/apiResults";

const API_MODULE = "epm";
const USE_MOCK = import.meta.env.VITE_epm_USE_MOCK === "true";
const MOCK_KEY = "mock:epm:Indicators";

export const IndicatorApi = {
  /* ─── دریافت لیست ─── */
  GetList: async (
      Request: GetIndicatorListQuery
    ): Promise<IndicatorDto[]> => {
      if (USE_MOCK) {
        await mockDelay(150);
        return mockLoad<IndicatorDto[]>(MOCK_KEY, [])
          .slice(Request.skip || 0, (Request.skip || 0) + (Request.take || 100));
      }
      const api = getAPI(API_MODULE);
     
      const response = await api.get<IndicatorDto[]>(
        `/api/epm/Indicator/GetList`,
        { params: Request, withCredentials: true },
      );
      return response.data;
    },

  /* ─── لیست انتخابی ─── */
  GetSelectionList: async (
      Request: GetIndicatorSelectionListQuery
    ): Promise<SelectionListDto[]> => {
    if (USE_MOCK) {
      await mockDelay(150);
      return mockLoad<IndicatorDto[]>(MOCK_KEY, []).map((a) => ({
        value: a.id,
        label: a.code,
        display: a.title,
      }));
    }
    const api = getAPI(API_MODULE);
    const response = await api.get<SelectionListDto[]>(
      "/api/epm/Indicator/GetSelectionList",
      { params: Request, withCredentials: true },
    );
    return response.data;
  },

  /* ─── ایجاد ─── */
  create: async (command: CreateIndicatorCommand): Promise<string> => {
    if (USE_MOCK) {
      await mockDelay(300);
      const items = mockLoad<IndicatorDto[]>(MOCK_KEY, []);
      const mockEntity: IndicatorDto = {
        id: mockUid(),
        title: command.title,
        code: command.code,
        desirability: command.desirability,
        isCurrent: command.isCurrent,
        manuality: command.manuality,
        measure: command.measure,
        period: command.period,
        type: command.type,
        effectiveFrom: command.effectiveFrom ?? null,
        effectiveTo: command.effectiveTo ?? null,
        formula: command.formula ?? null,
        lkpForm: command.lkpForm ?? null,        
        description: command.description,        
      };
      items.push(mockEntity);
      mockSave(MOCK_KEY, items);
      return mockEntity.id;
    }
    const api = getAPI(API_MODULE);
    const response = await api.post<string>(
      "/api/epm/Indicator/create", 
      command, 
      { withCredentials: true  }
    );
    return response.data;
  },
batchCreate: async (commands: CreateIndicatorCommand[]): Promise<BatchResultWithoutData> => {
  if (USE_MOCK) {
    await mockDelay(300);
    const items = mockLoad<IndicatorDto[]>(MOCK_KEY, []);
    commands.forEach((command) => {
      const mockEntity: IndicatorDto = {
        id: mockUid(),
        title: command.title,
        code: command.code,
        desirability: command.desirability,
        isCurrent: command.isCurrent,
        manuality: command.manuality,
        measure: command.measure,
        period: command.period,
        type: command.type,
        effectiveFrom: command.effectiveFrom ?? null,
        effectiveTo: command.effectiveTo ?? null,
        formula: command.formula ?? null,
        lkpForm: command.lkpForm ?? null,        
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
    "/api/epm/Indicator/batch",
    { commands: commands },
    { withCredentials: true }
  );
  return response.data;
},
  /* ─── ویرایش ─── */
  update: async (command: UpdateIndicatorCommand): Promise<boolean> => {
    if (USE_MOCK) {
      await mockDelay(300);
      const items = mockLoad<IndicatorDto[]>(MOCK_KEY, []);
      const idx = items.findIndex((a) => a.id === command.id);
      if (idx < 0) throw new Error("حساب پیدا نشد");
      items[idx] = {
        ...items[idx],
        title: command.title ?? items[idx].title,
        code: command.code ?? items[idx].code,
        desirability: command.desirability ?? items[idx].desirability,
        isCurrent: command.isCurrent ?? items[idx].isCurrent,
        manuality: command.manuality ?? items[idx].manuality,
        measure: command.measure ?? items[idx].measure,
        period: command.period ?? items[idx].period,
        type: command.type ?? items[idx].type,
        effectiveFrom: command.effectiveFrom ?? items[idx].effectiveFrom,
        effectiveTo: command.effectiveTo ?? items[idx].effectiveTo,
        formula: command.formula ?? items[idx].formula,
        lkpForm: command.lkpForm ?? items[idx].lkpForm,
        description: command.description ?? items[idx].description,
        id: items[idx].id,
      };
      mockSave(MOCK_KEY, items);
      return true;
    }
    const api = getAPI(API_MODULE);
    const response = await api.put<boolean>(
      `/api/epm/Indicator/${command.id}`,
      command,
      { withCredentials: true },
    );
    return response.data;
  },

batchUpdate: async (commands: UpdateIndicatorCommand[]): Promise<BatchResultWithoutData> => {
  if (USE_MOCK) {
    await mockDelay(300);
    const items = mockLoad<IndicatorDto[]>(MOCK_KEY, []);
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
        desirability: data.desirability ?? items[idx].desirability,
        isCurrent: data.isCurrent ?? items[idx].isCurrent,
        manuality: data.manuality ?? items[idx].manuality,
        measure: data.measure ?? items[idx].measure,
        period: data.period ?? items[idx].period,
        type: data.type ?? items[idx].type,
        effectiveFrom: data.effectiveFrom ?? items[idx].effectiveFrom,
        effectiveTo: data.effectiveTo ?? items[idx].effectiveTo,
        formula: data.formula ?? items[idx].formula,
        lkpForm: data.lkpForm ?? items[idx].lkpForm,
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
      `/api/epm/Indicator/batch`,
      { commands: commands },
      { withCredentials: true }
    );
    return response.data; 
  },

  /* ─── حذف ─── */
  delete: async (command: DeleteIndicatorCommand): Promise<boolean> => {
    if (USE_MOCK) {
      await mockDelay(200);
      const items = mockLoad<IndicatorDto[]>(MOCK_KEY, []);
      mockSave(
        MOCK_KEY,
        items.filter((a) => a.id !== command.id ),
      );
      return true;
    }
    const api = getAPI(API_MODULE);
    const response = await api.post<boolean>(
      `/api/epm/Indicator/delete/${command.id}`,
      command,
      { withCredentials: true },
    );
    return response.data;
  },
batchDelete: async (commands: DeleteIndicatorCommand[]): Promise<BatchResultWithoutData> => {
  if (USE_MOCK) {
    await mockDelay(200);
    const items = mockLoad<IndicatorDto[]>(MOCK_KEY, []);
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
    "/api/epm/Indicator/delete/batch",
    {  commands: commands  },
    { withCredentials: true }
  );
  return response.data;
},
};
