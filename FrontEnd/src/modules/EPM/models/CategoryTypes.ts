//src

import { HierarchicalEntity } from "@/core/models/HierarchicalEntity";

export interface CategoryDto  extends HierarchicalEntity {
 
  code: string;
  title: string;
  orderNum: number;
  description?: string | null;
}
export interface GetCategoryListQuery {
  searchText?: string | null; 
  take?: number | null;
  skip?: number | null;
}
export interface GetCategorySelectionListQuery {
  searchText?: string | null; 
}
export interface CreateCategoryCommand {
  code: string;
  title: string;
  orderNum: number;
  parentId?: string | null;
  description?: string | null;
}

export interface UpdateCategoryCommand {
  id: string;
  code?: string | null;
  title?: string | null;
  orderNum?: number | null;
  parentId?: string | null;
  description?: string | null;
}
export interface DeleteCategoryCommand {
  id: string;
  title?: string | null;
}