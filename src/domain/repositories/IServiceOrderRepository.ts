import { ServiceOrder, ServiceOrderCommentItem } from "../entities/ServiceOrder.js";

export interface ServiceOrderFilter {
  paymentStatus?: string;
  unit?: string;
  maintenanceRequestId?: string;
}

export interface IServiceOrderRepository {
  findAll(filter?: ServiceOrderFilter): Promise<ServiceOrder[]>;
  findById(id: string): Promise<ServiceOrder | null>;
  create(order: ServiceOrder): Promise<ServiceOrder>;
  update(order: ServiceOrder): Promise<ServiceOrder>;
  delete(id: string): Promise<void>;
  addComment(
    serviceOrderId: string,
    userId: string,
    comment: string
  ): Promise<ServiceOrderCommentItem>;
}
