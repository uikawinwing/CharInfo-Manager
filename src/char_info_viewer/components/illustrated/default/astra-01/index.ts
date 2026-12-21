import AstraDivinity from './AstraDivinity.vue';
import type { IllustratedRendererOverrides } from '../../types';
import AstraHeader from './AstraHeader.vue';
import AstraOverview from './AstraOverview.vue';
import AstraPortrait from './AstraPortrait.vue';
import AstraNavigation from './AstraNavigation.vue';
import './layout.scss';
import './auto.scss';

export const astra01: IllustratedRendererOverrides = {
  header: AstraHeader,
  divinity: AstraDivinity,
  overview: AstraOverview,
  portrait: AstraPortrait,
  navigation: AstraNavigation,
};
