import { rs } from '@rstest/core';
import line from '../../src/charts/line.js';
import tooltip from '../../src/charts/tooltip.js';
import dataBuilder from '../fixtures/lineChartDataBuilder.js';
import { useBritechart } from '../../src/react/use-britechart.js';

rs.mock('react', () => ({
    useRef: () => globalThis.testChartRef,
    useEffect: (effect) => { globalThis.testChartEffect = effect; },
}));

describe('React chart lifecycle', () => {
    it('mounts a tooltip after renders and disconnects the observer on cleanup', () => {
        const originalObserver = globalThis.ResizeObserver;
        const observers = [];
        globalThis.ResizeObserver = class {
            constructor(callback) {
                this.callback = callback;
                this.disconnected = false;
                observers.push(this);
            }
            observe() {}
            disconnect() { this.disconnected = true; }
        };
        const parent = document.createElement('div');
        const container = document.createElement('div');
        parent.appendChild(container);
        document.body.appendChild(parent);
        globalThis.testChartRef = { current: container };
        const tip = tooltip();
        const data = new dataBuilder.LineDataBuilder().with5Topics().build();
        let renders = 0;
        let cleanups = 0;

        try {
            useBritechart({
                chartFactory: line,
                data,
                configure: (chart) => chart.width(700).tooltipThreshold(600).autoResize(true),
                onRender: (chart, selection) => {
                    renders++;
                    selection.select('.hover-marker').datum([]).call(tip);
                    return () => { cleanups++; };
                },
            });
            const cleanup = globalThis.testChartEffect();
            expect(container.querySelectorAll('.britechart-tooltip').length).toBe(1);
            expect(renders).toBe(1);

            observers.at(-1).callback([{ contentRect: { width: 800 } }]);
            expect(renders).toBe(2);
            expect(cleanups).toBe(1);
            expect(container.querySelectorAll('.britechart-tooltip').length).toBe(1);
            cleanup();
            expect(cleanups).toBe(2);
            expect(observers.every((observer) => observer.disconnected)).toBe(true);
            expect(container.children.length).toBe(0);
            observers.at(-1).callback([{ contentRect: { width: 900 } }]);
            expect(container.children.length).toBe(0);
            expect(renders).toBe(2);

            const cleanupAgain = globalThis.testChartEffect();
            expect(container.querySelectorAll('.britechart-tooltip').length).toBe(1);
            cleanupAgain();
        } finally {
            parent.remove();
            globalThis.ResizeObserver = originalObserver;
            delete globalThis.testChartRef;
            delete globalThis.testChartEffect;
        }
    });
});