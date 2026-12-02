import {
  foundationRepository,
  type FoundationRepository,
} from './foundation.repository.js';

export class FoundationService {
  constructor(private readonly repository: FoundationRepository = foundationRepository) {}

  public async getOverview() {
    const [settings, roles, modulesResult] = await Promise.all([
      this.repository.getPublicSettings(),
      this.repository.getRoles(),
      this.repository.listModules(1, 20),
    ]);

    return {
      settings,
      roles,
      modules: modulesResult.items,
    };
  }

  public async listModules(page: number, limit: number) {
    return this.repository.listModules(page, limit);
  }
}

export const foundationService = new FoundationService();
