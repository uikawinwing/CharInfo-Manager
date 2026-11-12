<template>
  <div class="dx-decoration venus-dx-decoration" aria-hidden="true">
    <div class="venus-shell-rim"></div>
    <div class="venus-shell-inner-frame"></div>
  </div>
</template>

<style scoped>
.venus-shell-rim {
  position: absolute;
  inset: 0 var(--dx-nav-inline-size) var(--dx-nav-block-size) 0;
  z-index: 6;
  padding: 2px;
  border-radius: inherit;
  background:
    linear-gradient(180deg, rgba(255, 238, 172, 0.98) 0%, rgba(86, 171, 220, 0.64) 48%, rgba(22, 75, 143, 0.86) 100%),
    linear-gradient(90deg, rgba(112, 229, 189, 0.16), rgba(255, 252, 235, 0.58), rgba(112, 229, 189, 0.16));
  filter: drop-shadow(0 0 7px rgba(246, 217, 130, 0.18)) drop-shadow(0 0 12px rgba(86, 171, 220, 0.1));
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask-composite: exclude;
}

.venus-shell-inner-frame {
  position: absolute;
  inset: 9px calc(var(--dx-nav-inline-size) + 9px) calc(var(--dx-nav-block-size) + 9px) 9px;
  z-index: 6;
  border: 1px solid rgba(185, 215, 232, 0.18);
  border-radius: 10px;
  background:
    linear-gradient(135deg, rgba(246, 217, 130, 0.92) 0 18px, transparent 18px) top left / 74px 74px no-repeat,
    linear-gradient(225deg, rgba(246, 217, 130, 0.92) 0 18px, transparent 18px) top right / 74px 74px no-repeat,
    linear-gradient(45deg, rgba(86, 171, 220, 0.62) 0 16px, transparent 16px) bottom left / 66px 66px no-repeat,
    linear-gradient(315deg, rgba(86, 171, 220, 0.62) 0 16px, transparent 16px) bottom right / 66px 66px no-repeat;
  box-shadow:
    inset 0 0 0 1px rgba(246, 217, 130, 0.08),
    inset 0 0 26px rgba(86, 171, 220, 0.05);
}
</style>
