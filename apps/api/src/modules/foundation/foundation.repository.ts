import { prisma } from '../../config/prisma.js';

export class FoundationRepository {
  public async getPublicSettings() {
    return prisma.platformSetting.findMany({
      where: { isPublic: true },
      orderBy: { key: 'asc' },
      select: {
        key: true,
        value: true,
        valueType: true,
        category: true,
        description: true,
      },
    });
  }

  public async getRoles() {
    return prisma.role.findMany({
      orderBy: { code: 'asc' },
      select: {
        code: true,
        name: true,
        description: true,
      },
    });
  }

  public async listModules(page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.moduleRegistry.findMany({
        orderBy: { moduleNumber: 'asc' },
        skip,
        take: limit,
        select: {
          moduleNumber: true,
          slug: true,
          name: true,
          routePrefix: true,
          status: true,
          version: true,
        },
      }),
      prisma.moduleRegistry.count(),
    ]);

    return { items, total };
  }
}

export const foundationRepository = new FoundationRepository();
