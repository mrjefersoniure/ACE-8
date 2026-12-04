import { MaintenanceRequest, MaintenanceCommentItem } from "../entities/MaintenanceRequest.js";

export interface MaintenanceFilter {
  status?: string;
  priority?: string;
  unit?: string;
}

export interface IMaintenanceRepository {
  findAll(filter?: MaintenanceFilter): Promise<MaintenanceRequest[]>;
  findById(id: string): Promise<MaintenanceRequest | null>;
  create(request: MaintenanceRequest): Promise<MaintenanceRequest>;
  update(request: MaintenanceRequest): Promise<MaintenanceRequest>;
  delete(id: string): Promise<void>;
  addComment(
    maintenanceRequestId: string,
    userId: string,
    comment: string
  ): Promise<MaintenanceCommentItem>;
}
