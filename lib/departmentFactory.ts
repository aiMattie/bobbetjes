import type { DepartmentData, BobbetjeData, SpriteConfig } from '@/game/types';
import { DEPARTMENT_COLORS } from '@/game/types';
import type { DepartmentType } from '@/lib/types';

/** Default bobbetje config per department type */
const BOBBETJE_DEFAULTS: Record<DepartmentType, { name: string; hairColor: string; hairStyle: SpriteConfig['hairStyle']; accessory: SpriteConfig['accessoryType'] }> = {
  directie: { name: 'MHard', hairColor: '#1E293B', hairStyle: 'bigcurly', accessory: 'necklace' },
  sales: { name: 'Bobbette', hairColor: '#1A1A2E', hairStyle: 'afro', accessory: 'earrings' },
  developer: { name: 'Daan', hairColor: '#2C1810', hairStyle: 'short', accessory: 'headphones' },
  design: { name: 'Dina', hairColor: '#8B4513', hairStyle: 'long', accessory: 'glasses' },
  qa: { name: 'Tessa', hairColor: '#4A2C0A', hairStyle: 'ponytail', accessory: 'glasses' },
  project_management: { name: 'Pieter', hairColor: '#1A1A2E', hairStyle: 'short', accessory: 'bowtie' },
  devops: { name: 'Omar', hairColor: '#0D0D0D', hairStyle: 'bald', accessory: 'headphones' },
  marketing: { name: 'Mila', hairColor: '#6B2D0F', hairStyle: 'curly', accessory: 'flower' },
  hr: { name: 'Henk', hairColor: '#3B2507', hairStyle: 'spiky', accessory: 'none' },
  legal: { name: 'Jan', hairColor: '#1E293B', hairStyle: 'short', accessory: 'glasses' },
  finance: { name: 'Fien', hairColor: '#5C3317', hairStyle: 'braids', accessory: 'earrings' },
  support: { name: 'Sara', hairColor: '#2C1810', hairStyle: 'long', accessory: 'headphones' },
  data_analytics: { name: 'Dennis', hairColor: '#0D0D0D', hairStyle: 'curly', accessory: 'glasses' },
  scrum_master: { name: 'Sanne', hairColor: '#4A2C0A', hairStyle: 'ponytail', accessory: 'none' },
  product_owner: { name: 'Paula', hairColor: '#6B2D0F', hairStyle: 'bigcurly', accessory: 'flower' },
  rd: { name: 'Rob', hairColor: '#1A1A2E', hairStyle: 'spiky', accessory: 'glasses' },
  documentation: { name: 'Doris', hairColor: '#0A2C4A', hairStyle: 'long', accessory: 'glasses' },
};

/**
 * Create a new DepartmentData with a default bobbetje for the given type.
 */
export function createDepartmentForType(type: DepartmentType): DepartmentData {
  const deptId = `dept-${type}`;
  const defaults = BOBBETJE_DEFAULTS[type];
  const clothingColor = DEPARTMENT_COLORS[type];

  const bobbetje: BobbetjeData = {
    id: `bobbetje-${type}-1`,
    departmentId: deptId,
    name: defaults.name,
    mood: 'happy',
    level: 1,
    productivity: 1.0,
    specialization: '',
    llmProvider: 'claude',
    spriteConfig: {
      skinColor: '#8D5524',
      hairColor: defaults.hairColor,
      hairStyle: defaults.hairStyle,
      clothingColor,
      accessoryType: defaults.accessory,
    },
    isWorking: false,
  };

  return {
    id: deptId,
    type,
    status: 'active',
    positionX: 0,
    positionY: 0,
    floor: 1,
    bobbetjes: [bobbetje],
  };
}
