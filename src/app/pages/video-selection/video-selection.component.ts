import { Component, OnDestroy, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { HackerNewsService } from '../../api/hacker-news.service';
import { AuthService } from '../../api/auth.service';
import * as moment from 'moment';

@Component({
  selector: 'app-video-selection',
  templateUrl: './video-selection.component.html',
  styleUrls: ['./video-selection.component.scss'],
})
export class VideoSelectionComponent implements OnInit, OnDestroy {
  private static readonly MAX_SELECTION = 15;
  private static readonly POLL_INTERVAL = 5000;

  // 五个吸引力维度 + 中国相关度，与后端打分维度一一对应
  private readonly dimensionLabels: Record<string, string> = {
    impact: '冲击力',
    novelty: '新奇度',
    handsOn: '上手价值',
    buzz: '话题性',
    story: '故事性',
    chinaRelevance: '中国相关',
  };

  // 排序键：综合评分或任一维度分，列表按所选键倒序
  sortKey = 'total';
  readonly sortOptions: Array<{ key: string; label: string }> = [
    { key: 'total', label: '综合评分' },
    { key: 'impact', label: '冲击力' },
    { key: 'novelty', label: '新奇度' },
    { key: 'handsOn', label: '上手价值' },
    { key: 'buzz', label: '话题性' },
    { key: 'story', label: '故事性' },
    { key: 'chinaRelevance', label: '中国相关' },
  ];

  get sortedItems(): any[] {
    const items: any[] = this.resp?.items || [];
    const valueOf = (item: any) =>
      this.sortKey === 'total'
        ? item.totalScore
        : item.dimensions?.[this.sortKey];
    return [...items].sort(
      (a, b) => (valueOf(b) ?? -1) - (valueOf(a) ?? -1)
    );
  }

  setSort(key: string): void {
    this.sortKey = key;
  }

  date = moment().subtract(1, 'day').format('YYYY-MM-DD');
  resp: any = null;
  loading = false;
  saving = false;
  savedFlag = false;
  error = '';
  limitTip = false;
  private pollTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private hackerNewsService: HackerNewsService,
    private authService: AuthService
  ) {}

  get isLoggedIn(): boolean {
    return this.authService.isLoggedIn();
  }

  ngOnInit() {
    this.loadData();
  }

  ngOnDestroy() {
    this.stopPolling();
  }

  get selectedCount(): number {
    return (this.resp?.items || []).filter(
      (item: any) => item._selected
    ).length;
  }

  get analyzing(): boolean {
    return !!this.resp?.analyzing;
  }

  get maxSelection(): number {
    return VideoSelectionComponent.MAX_SELECTION;
  }

  onDateChange(): void {
    this.savedFlag = false;
    this.loadData();
  }

  loadData(silent = false): void {
    if (!this.isLoggedIn) {
      return;
    }
    if (!silent) {
      this.loading = true;
    }
    this.error = '';
    const prevDate = this.resp?.date;
    const prevItems: any[] = this.resp?.items || [];
    this.hackerNewsService.getVideoSelection(this.date).subscribe({
      next: (resp: any) => {
        // 保留本地的勾选与摘要展开状态；换日期时以服务端的 selected 为准
        const keepLocal = prevDate === resp.date;
        const prevMap = new Map(prevItems.map((it: any) => [it.id, it]));
        resp.items = (resp.items || []).map((it: any) => {
          const prev = keepLocal ? prevMap.get(it.id) : undefined;
          return {
            ...it,
            _selected: prev ? prev._selected : it.selected,
            _showSummary: prev ? prev._showSummary : false,
          };
        });
        this.resp = resp;
        this.loading = false;
        this.syncPolling();
      },
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.error =
          err.status === 401
            ? '请先登录后再使用选题功能（登录已失效请重新登录）'
            : '加载选题数据失败，请稍后重试';
        this.stopPolling();
      },
    });
  }

  // 后端还在打分时定时轮询，直到全部条目分析完成
  private syncPolling(): void {
    const analyzing = this.analyzing;
    if (analyzing && !this.pollTimer) {
      this.pollTimer = setInterval(() => {
        this.loadData(true);
      }, VideoSelectionComponent.POLL_INTERVAL);
    } else if (!analyzing && this.pollTimer) {
      this.stopPolling();
    }
  }

  private stopPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  toggleSelect(item: any): void {
    if (
      !item._selected &&
      this.selectedCount >= VideoSelectionComponent.MAX_SELECTION
    ) {
      this.limitTip = true;
      setTimeout(() => (this.limitTip = false), 1500);
      return;
    }
    item._selected = !item._selected;
    this.savedFlag = false;
  }

  toggleSummary(item: any): void {
    item._showSummary = !item._showSummary;
  }

  // 把五个维度转成模板可遍历的数组（带 key 供颜色样式使用），未打分的条目返回空
  dimensionList(
    item: any
  ): Array<{ key: string; label: string; value: number | null }> {
    const d = item?.dimensions;
    if (!d) return [];
    return Object.keys(this.dimensionLabels).map((key) => ({
      key,
      label: this.dimensionLabels[key],
      value: typeof d[key] === 'number' ? d[key] : null,
    }));
  }

  saveSelection(): void {
    if (this.saving || this.selectedCount === 0) return;
    this.saving = true;
    this.savedFlag = false;
    const ids = (this.resp?.items || [])
      .filter((item: any) => item._selected)
      .map((item: any) => item.id);
    this.hackerNewsService.saveVideoSelection(this.date, ids).subscribe({
      next: (resp: any) => {
        this.saving = false;
        this.savedFlag = true;
        // 后端可能因超限截断，以返回的 saved 为准同步勾选状态
        if (resp?.truncated) {
          const kept = new Set(ids.slice(0, resp.saved));
          (this.resp?.items || []).forEach((item: any) => {
            if (item._selected && !kept.has(item.id)) {
              item._selected = false;
            }
          });
        }
        setTimeout(() => (this.savedFlag = false), 3000);
      },
      error: (err: HttpErrorResponse) => {
        this.saving = false;
        this.error =
          err.status === 401
            ? '登录已失效，请重新登录后再保存'
            : '保存终选名单失败，请稍后重试';
      },
    });
  }
}
