import { useEffect, useRef } from 'react';
import { select } from 'd3';

/**
 * Mount a Britecharts chart on a div and redraw it when the data or
 * caller-supplied dependencies change.
 *
 * @template TChart
 * @template TData
 * @param {object} options
 * @param {() => TChart} options.chartFactory
 * @param {TData} options.data
 * @param {(chart: TChart, containerWidth: number) => void} options.configure
 * @param {Record<string, Function>=} options.onEvents
 * @param {(chart: TChart, container: import('d3').Selection<HTMLDivElement, unknown, null, undefined>) => (void | (() => void))=} options.onRender Called after rendering and auto-resize; may return a cleanup function.
 * @param {unknown[]=} options.dependencies
 * @returns {import('react').RefObject<HTMLDivElement | null>}
 */
export function useBritechart({
    chartFactory,
    data,
    configure,
    onEvents,
    onRender,
    dependencies = [],
}) {
    const containerRef = useRef(null);

    useEffect(() => {
        if (!containerRef.current || !data) {
            return undefined;
        }

        const chart = chartFactory();
        const container = select(containerRef.current);
        const containerWidth = containerRef.current.clientWidth || 700;
        let renderCleanup;

        const afterRender = () => {
            if (typeof renderCleanup === 'function') {
                renderCleanup();
            }
            renderCleanup = onRender && onRender(chart, container);
        };

        configure(chart, containerWidth);

        if (onEvents) {
            Object.entries(onEvents).forEach(([event, handler]) => {
                if (typeof chart.on === 'function') {
                    chart.on(event, handler);
                }
            });
        }

        chart.__afterResize = afterRender;
        container.datum(data).call(chart);
        afterRender();

        return () => {
            chart.__afterResize = null;
            if (chart.__resizeObserver) {
                chart.__resizeObserver.disconnect();
                chart.__resizeObserver = null;
            }
            if (typeof renderCleanup === 'function') {
                renderCleanup();
            }
            container.selectAll('*').remove();
            container.datum([]);
        };
    }, [data, ...dependencies]);

    return containerRef;
}

export default useBritechart;
