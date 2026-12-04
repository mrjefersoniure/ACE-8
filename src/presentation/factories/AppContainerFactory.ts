import { ITokenService } from "../../application/interfaces/SecurityInterfaces.js";
import {
  AuthenticateUserUseCase,
  GetCurrentUserUseCase,
  RegisterUserUseCase,
} from "../../application/use-cases/AuthUseCases.js";
import {
  AddMaintenanceCommentUseCase,
  CreateMaintenanceRequestUseCase,
  DeleteMaintenanceRequestUseCase,
  GetMaintenanceMetricsUseCase,
  GetMaintenanceRequestByIdUseCase,
  ListMaintenanceRequestsUseCase,
  TransitionMaintenanceStatusUseCase,
} from "../../application/use-cases/MaintenanceUseCases.js";
import {
  AddServiceOrderCommentUseCase,
  CreateServiceOrderUseCase,
  DeleteServiceOrderUseCase,
  GetServiceOrderByIdUseCase,
  ListServiceOrdersUseCase,
  TransitionServiceOrderStatusUseCase,
} from "../../application/use-cases/ServiceOrderUseCases.js";
import { DomainEventDispatcher } from "../../domain/events/DomainEvent.js";
import { IMaintenanceRepository } from "../../domain/repositories/IMaintenanceRepository.js";
import { IServiceOrderRepository } from "../../domain/repositories/IServiceOrderRepository.js";
import { IUserRepository } from "../../domain/repositories/IUserRepository.js";
import { SlaStrategyRegistry } from "../../domain/strategies/PrioritySlaStrategy.js";
import { prisma } from "../../infrastructure/database/prismaClient.js";
import { PrismaMaintenanceRepository } from "../../infrastructure/database/PrismaMaintenanceRepository.js";
import { PrismaServiceOrderRepository } from "../../infrastructure/database/PrismaServiceOrderRepository.js";
import { PrismaUserRepository } from "../../infrastructure/database/PrismaUserRepository.js";
import { AuditLogObserver } from "../../infrastructure/notifications/AuditLogObserver.js";
import { BcryptPasswordHasher } from "../../infrastructure/security/BcryptPasswordHasher.js";
import { JwtTokenService } from "../../infrastructure/security/JwtTokenService.js";
import { AuthController } from "../controllers/AuthController.js";
import { MaintenanceController } from "../controllers/MaintenanceController.js";
import { ServiceOrderController } from "../controllers/ServiceOrderController.js";

export interface AppDependencies {
  userRepository: IUserRepository;
  maintenanceRepository: IMaintenanceRepository;
  serviceOrderRepository: IServiceOrderRepository;
  tokenService: ITokenService;
  auditObserver: AuditLogObserver;
  authController: AuthController;
  maintenanceController: MaintenanceController;
  serviceOrderController: ServiceOrderController;
}

/**
 * Padrão GoF Factory Method + GRASP Creator:
 * Monta todo o grafo de dependências respeitando Inversão de Dependência (SOLID DIP).
 */
export class AppContainerFactory {
  public static createWithPrisma(
    jwtSecret = process.env.JWT_SECRET || "zaut-aps2-mvp-secret-key-2026"
  ): AppDependencies {
    const userRepository = new PrismaUserRepository(prisma);
    const maintenanceRepository = new PrismaMaintenanceRepository(prisma);
    const serviceOrderRepository = new PrismaServiceOrderRepository(prisma);

    return AppContainerFactory.createWithRepositories({
      userRepository,
      maintenanceRepository,
      serviceOrderRepository,
      jwtSecret,
    });
  }

  public static createWithRepositories(params: {
    userRepository: IUserRepository;
    maintenanceRepository: IMaintenanceRepository;
    serviceOrderRepository: IServiceOrderRepository;
    jwtSecret?: string;
  }): AppDependencies {
    const passwordHasher = new BcryptPasswordHasher(10);
    const tokenService = new JwtTokenService(
      params.jwtSecret ?? "zaut-aps2-mvp-secret-key-2026"
    );
    const slaRegistry = new SlaStrategyRegistry();

    const eventDispatcher = new DomainEventDispatcher();
    const auditObserver = new AuditLogObserver();
    eventDispatcher.subscribe("maintenance.created", auditObserver);
    eventDispatcher.subscribe("maintenance.status_changed", auditObserver);
    eventDispatcher.subscribe("service_order.created", auditObserver);
    eventDispatcher.subscribe("service_order.status_changed", auditObserver);

    const authController = new AuthController(
      new RegisterUserUseCase(params.userRepository, passwordHasher, tokenService),
      new AuthenticateUserUseCase(params.userRepository, passwordHasher, tokenService),
      new GetCurrentUserUseCase(params.userRepository)
    );

    const maintenanceController = new MaintenanceController(
      new CreateMaintenanceRequestUseCase(params.maintenanceRepository, eventDispatcher, slaRegistry),
      new ListMaintenanceRequestsUseCase(params.maintenanceRepository),
      new GetMaintenanceRequestByIdUseCase(params.maintenanceRepository),
      new TransitionMaintenanceStatusUseCase(params.maintenanceRepository, eventDispatcher),
      new AddMaintenanceCommentUseCase(params.maintenanceRepository),
      new DeleteMaintenanceRequestUseCase(params.maintenanceRepository),
      new GetMaintenanceMetricsUseCase(params.maintenanceRepository)
    );

    const serviceOrderController = new ServiceOrderController(
      new CreateServiceOrderUseCase(
        params.serviceOrderRepository,
        params.maintenanceRepository,
        eventDispatcher
      ),
      new ListServiceOrdersUseCase(params.serviceOrderRepository),
      new GetServiceOrderByIdUseCase(params.serviceOrderRepository),
      new TransitionServiceOrderStatusUseCase(params.serviceOrderRepository, eventDispatcher),
      new AddServiceOrderCommentUseCase(params.serviceOrderRepository),
      new DeleteServiceOrderUseCase(params.serviceOrderRepository)
    );

    return {
      userRepository: params.userRepository,
      maintenanceRepository: params.maintenanceRepository,
      serviceOrderRepository: params.serviceOrderRepository,
      tokenService,
      auditObserver,
      authController,
      maintenanceController,
      serviceOrderController,
    };
  }
}
