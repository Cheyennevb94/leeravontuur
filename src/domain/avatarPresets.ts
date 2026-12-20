// Snelle looks voor de kledingkast (upgrade dec 2026). Enkel kleren en kleuren:
// kapsel, hoofddoek, huid, ogen en gezicht blijven altijd zoals het kind ze koos.
// Geen jongens- of meisjeslooks: elke look is voor iedereen.
import type { AvatarLook } from './avatar';

export interface LookPreset { id: string; title: string; patch: Partial<AvatarLook> }

const plain = { outfit: 'geen', dress: 'geen', jacket: 'geen' } as const;

export const LOOK_PRESETS: LookPreset[] = [
  { id: 'sportief', title: 'Sportief', patch: { ...plain, top: 'tshirt', topColor: 5, bottom: 'kortebroek', bottomColor: 10, shoes: 'sneakers', shoeColor: 9, accColor: 7 } },
  { id: 'gezellig', title: 'Gezellig', patch: { ...plain, top: 'hoodie', topColor: 6, bottom: 'legging', bottomColor: 12, shoes: 'pantoffels', shoeColor: 0, accColor: 2 } },
  { id: 'feestelijk', title: 'Feestelijk', patch: { ...plain, dress: 'feestjurk', dressColor: 0, shoes: 'ballerinas', shoeColor: 2, accColor: 2 } },
  { id: 'netjes', title: 'Netjes', patch: { ...plain, top: 'blouse', topColor: 9, bottom: 'broek', bottomColor: 10, shoes: 'laarzen', shoeColor: 13, accColor: 7 } },
  { id: 'kunstenaar', title: 'Kunstenaar', patch: { ...plain, top: 'langemouw', topColor: 2, bottom: 'tuinbroek', bottomColor: 5, shoes: 'sneakers', shoeColor: 7, accColor: 0 } },
  { id: 'zomer', title: 'Zomer', patch: { ...plain, dress: 'zomerjurk', dressColor: 8, shoes: 'sandalen', shoeColor: 13, accColor: 2 } },
  { id: 'winter', title: 'Winter', patch: { ...plain, top: 'trui', topColor: 3, bottom: 'broek', bottomColor: 11, jacket: 'winterjas', jacketColor: 4, shoes: 'laarzen', shoeColor: 12, accColor: 0 } },
  { id: 'regen', title: 'Regendag', patch: { ...plain, top: 'langemouw', topColor: 9, bottom: 'rokje', bottomColor: 10, jacket: 'regenjas', jacketColor: 2, shoes: 'laarzen', shoeColor: 2, accColor: 4 } }
];

/** Past een snelle look toe. Kapsel, huid, ogen, gezicht, accessoires en huisdier blijven. */
export function applyPreset(look: AvatarLook, p: LookPreset): AvatarLook {
  return { ...look, ...p.patch, hair: look.hair, skin: look.skin, eyes: look.eyes, eyeColor: look.eyeColor, face: look.face, hairColor: look.hairColor, scarfColor: look.scarfColor, accessories: look.accessories, pet: look.pet, petName: look.petName };
}
