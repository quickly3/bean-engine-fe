import { Component, Input } from '@angular/core';

/** JoJo 替身能力面板风格的六边形属性图：0~100 分映射为 A~E 等级 */
@Component({
  selector: 'vs-stat-panel',
  templateUrl: './stat-panel.component.html',
  styleUrls: ['./stat-panel.component.scss'],
})
export class StatPanelComponent {
  @Input() dimensions: any = null;
  @Input() totalScore: number | null = null;

  // 图形几何常量：六边形中心与半径（SVG viewBox 0 0 170 160）
  private readonly cx = 85;
  private readonly cy = 82;
  private readonly r = 50;

  private readonly axes = [
    { key: 'impact', label: '冲击', },
    { key: 'novelty', label: '新奇' },
    { key: 'handsOn', label: '上手' },
    { key: 'buzz', label: '话题' },
    { key: 'story', label: '故事' },
    { key: 'chinaRelevance', label: '中国' },
  ];

  private vertexAt(i: number, radius: number): { x: number; y: number } {
    // 从正上方开始，每 60° 一个顶点
    const angle = ((-90 + i * 60) * Math.PI) / 180;
    return {
      x: this.cx + radius * Math.cos(angle),
      y: this.cy + radius * Math.sin(angle),
    };
  }

  private scoreAt(key: string): number {
    const v = this.dimensions?.[key];
    return typeof v === 'number' ? Math.max(0, Math.min(100, v)) : 0;
  }

  // 网格环：100% / 75% / 50% / 25% 四层同心六边形
  ringPoints(fraction: number): string {
    return this.axes
      .map((_, i) => {
        const p = this.vertexAt(i, this.r * fraction);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
  }

  // 数值多边形：各维度得分围成的填充区
  get valuePoints(): string {
    return this.axes
      .map((axis, i) => {
        const p = this.vertexAt(i, this.r * (this.scoreAt(axis.key) / 100));
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');
  }

  // 六条轴线端点
  get axisEnds(): Array<{ x: number; y: number }> {
    return this.axes.map((_, i) => this.vertexAt(i, this.r));
  }

  // 顶点维度短标签：向外偏移 15px，按方位微调锚点
  get axisLabels(): Array<{
    x: number;
    y: number;
    anchor: string;
    text: string;
  }> {
    return this.axes.map((axis, i) => {
      const p = this.vertexAt(i, this.r + 15);
      const anchor =
        i === 1 || i === 2 ? 'start' : i === 4 || i === 5 ? 'end' : 'middle';
      return { x: p.x, y: p.y + 3, anchor, text: axis.label };
    });
  }

  // 顶点内侧的等级字母：固定在内环位置
  get vertexGrades(): Array<{ x: number; y: number; grade: string }> {
    return this.axes.map((axis, i) => {
      const p = this.vertexAt(i, this.r - 19);
      return {
        x: p.x,
        y: p.y + 4,
        grade: this.grade(this.dimensions?.[axis.key]),
      };
    });
  }

  // 0~100 分映射 A~E 等级，无数据返回占位等级 NA
  grade(value: unknown): string {
    if (typeof value !== 'number') return 'NA';
    if (value >= 85) return 'A';
    if (value >= 70) return 'B';
    if (value >= 55) return 'C';
    if (value >= 40) return 'D';
    return 'E';
  }
}
