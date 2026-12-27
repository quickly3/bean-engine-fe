import { Injectable } from '@angular/core';
import {
  HttpClient,
  HttpHeaders,
  HttpParams,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from './auth.service';

export enum HackNewsSummaryJobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  SUCCESS = 'success',
  FAILED = 'failed',
}

export interface HackerNewsItem {
  id: number;
  state: string | null;
  by: string | null;
  descendants: number | null;
  score: number | null;
  time: number | null;
  title: string | null;
  subTitle?: string | null;
  title_cn?: string | null;
  category?: string | null;
  level?: number | null;
  text?: string | null;
  text_cn?: string | null;
  type?: string | null;
  url?: string | null;
  content?: string | null;
  summary_cn?: string | null;
  /** 是否已生成 AI 日报场景页 */
  scenePageGenerated?: boolean;
  fetchStatus?: HackNewsSummaryJobStatus | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface HackerNewsResponse {
  total: number;
  data: HackerNewsItem[];
  page: number;
  size: number;
}

@Injectable({ providedIn: 'root' })
export class HackerNewsService {
  apiURL: string;
  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {
    this.apiURL = environment.apiURL;
  }

  // 需要登录的接口统一携带 Bearer Token（无拦截器，沿用项目手动 header 模式）
  private authHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${this.authService.getToken()}`,
    });
  }

  /**
   * Fetch hacker news list from backend
   * @param page page number (default 1)
   * @param size page size (default 20)
   */
  getHackerNews(params:any): any{
    return this.http.post<HackerNewsResponse>(
      this.apiURL + '/search/getHackerNews',
      params
    );
  }

  /**
   * 触发后端抓取某条 hacker news 的内容
   * @param id hacker news 记录 id
   */
  summarizeJob(id: number): Observable<any> {
    return this.http.post(this.apiURL + '/hacknews/summarize-jobs', { id });
  }

  /**
   * 触发后端根据单条新闻的中文摘要生成 AI 日报场景页（结果存入后端 DB）
   */
  generateScenePage(id: number): Observable<any> {
    return this.http.post(this.apiURL + '/hacknews/scene-page', { id }, {
      headers: this.authHeaders(),
    });
  }

  /**
   * 获取已生成的 AI 日报场景页完整 HTML
   */
  getScenePage(id: number): Observable<string> {
    return this.http.get(this.apiURL + `/hacknews/scene-page/${id}`, {
      headers: this.authHeaders(),
      responseType: 'text',
    });
  }

  /**
   * 查询视频日报选题候选（含 AI 吸引力打分），缺省为昨天；需登录
   */
  getVideoSelection(date?: string): Observable<any> {
    let params = new HttpParams();
    if (date) {
      params = params.set('date', date);
    }
    return this.http.get(this.apiURL + '/hacknews/video-selection', {
      params,
      headers: this.authHeaders(),
    });
  }

  /**
   * 保存视频日报人工终选名单（最多 15 条）；需登录
   */
  saveVideoSelection(date: string, ids: number[]): Observable<any> {
    return this.http.post(
      this.apiURL + '/hacknews/video-selection',
      { date, ids },
      { headers: this.authHeaders() }
    );
  }
}
