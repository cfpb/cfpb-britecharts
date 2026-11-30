import { select } from 'd3';
import tooltip from '../../src/charts/tooltip.js';
import miniTooltip from '../../src/charts/mini-tooltip.js';

describe('tooltip lifecycle', () => {
    let container;

    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
    });

    afterEach(() => container.remove());

    [
        ['tooltip', tooltip, '.britechart-tooltip'],
        ['mini tooltip', miniTooltip, '.britechart-mini-tooltip'],
    ].forEach(([name, factory, selector]) => {
        it(`remounts the same ${name} instance after its chart is recreated`, () => {
            const instance = factory();
            const chart = select(container).append('svg');
            const oldHost = chart.append('g');

            oldHost.datum([]).call(instance);
            expect(oldHost.selectAll(selector).size()).toBe(1);
            chart.remove();

            const newHost = select(container).append('svg').append('g');
            newHost.datum([]).call(instance);
            expect(newHost.selectAll(selector).size()).toBe(1);
            expect(oldHost.selectAll(selector).size()).toBe(0);
            newHost.call(instance);
            expect(newHost.selectAll('.tooltip-text').size()).toBe(1);
        });
    });
});