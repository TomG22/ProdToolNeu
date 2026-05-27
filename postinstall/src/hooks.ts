import { init as initNeutralino } from '@neutralinojs/lib';
import { browser } from '$app/environment';

if (browser) initNeutralino();
