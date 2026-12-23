import { brand } from './Logo';

const palettes = [
  [brand.life, brand.dev],
  [brand.dev, brand.brain],
  [brand.brain, brand.life],
] as const;

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '?';
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]).toUpperCase();
}

interface AvatarProps {
  name: string;
  src?: string | null;
  /** Escolhe a combinação de cores das iniciais. */
  seed?: number;
  size?: number;
  className?: string;
}

/** Foto de perfil ou, sem ela, as iniciais sobre as cores da marca. Sempre decorativo: o nome aparece ao lado. */
export function Avatar({ name, src, seed = 0, size = 32, className = '' }: AvatarProps) {
  const [from, to] = palettes[Math.abs(seed) % palettes.length];
  return (
    <span className={`avatar ${className}`} aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), backgroundImage: src ? undefined : `linear-gradient(135deg, ${from}, ${to})` }}>
      {src ? <img src={src} alt="" /> : initials(name)}
    </span>
  );
}
