# Words the game uses

The user, 27 December: say that **you take half damage from projectiles**, and word everything about damage that way.

- You **take** damage, and you and your weapons **deal** it. Never "hurts", "does half" or "soaks up".
- **Melee**: any attack from right beside you. **Projectiles**: bullets, spit, bottles, pickaxes and the Warden's shield. **Explosions**: barrels, grenades, dynamite, cannonballs and whoever blows themselves up. **Hazards**: tiles with fire or acid.
- **Stunned** is an enemy losing its next turn, or you losing one action. Never "dizzy", "dazed" or "off balance". **Unaware** is not having noticed you. Enemies **die**; you **go down**.
- What a line says has to be exactly what the rules do. In `src/engine/damage.ts`, `Harm` is `close`, `shot` (projectiles), `blast` (explosions) or `burn` (hazards).
