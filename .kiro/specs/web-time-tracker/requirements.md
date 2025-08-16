# Requirements Document

## Introduction

このChrome拡張機能は、ユーザーがWebサイトを閲覧している時間をドメインやURLごとに自動計測し、1日の時間使用状況を可視化することで、時間の無駄遣いを認識できるようにする機能です。ユーザーが自分のWeb閲覧習慣を客観的に把握し、より効率的な時間管理を行えるようサポートします。

## 最終改善サマリー（改善指示対応版）

- **高精度タイムトラッキング**: Page Visibility API + ユーザーアクティビティ検出による精度向上
- **Service Worker永続化強化**: 双方向通信チャネル + 30秒生存確認 + 緊急データ保存
- **プライバシー保護強化**: URLサニタイゼーション + センシティブドメイン自動除外 + データ圧縮
- **制限管理システム強化**: タブブロック機能 + 段階的エスカレーション + 制限回避検出
- **データ移行システム**: 自動スキーマ移行 + バックアップ/ロールバック + 検証機能
- **セキュリティ強化**: CSP設定 + XSS保護 + データ暗号化
- **パフォーマンス最適化**: メモリ監視 + バッテリー消費最小化 + 非同期処理
- **ユーザビリティ向上**: オフライン対応 + データエクスポート/インポート + アクセシビリティ

## 段階的実装計画

### MVP（最小実行可能製品）
- 基本的な時間計測（Requirements 1, 2）
- 簡易統計表示（Requirements 4, 9の一部）
- 基本設定（Requirements 6の一部）
- データ構造基盤（Requirements 12の一部）

### Phase 2
- 詳細統計とグラフ表示（Requirements 5, 9）
- エクスポート機能（Requirements 11の一部）
- エラーハンドリング（Requirements 13）
- データ削除機能（Requirements 14）

### Phase 3
- 同期機能（Requirements 11.4）
- 週次・月次レポート（Requirements 11.1-2）
- カテゴリ分類（Requirements 11.5）
- 高度な設定とカスタマイズ

## Requirements

### Requirement 1

**User Story:** ユーザーとして、高精度なWebサイト閲覧時間の自動計測により、実際のアクティブ時間のみを正確に把握したい

#### Acceptance Criteria

1. WHEN ユーザーがWebページを開く THEN Page Visibility APIを使用してページの可視性を検出し、可視状態でのみ時間計測を開始する
2. WHEN ユーザーが別のタブに切り替える THEN visibilitychangeイベントで前のタブの計測を即座に停止し、新しいタブの計測を開始する
3. WHEN ユーザーがブラウザを最小化またはフォーカスを失う THEN document.visibilityState === 'hidden'を検出して時間計測を一時停止する
4. WHEN ユーザーがブラウザにフォーカスを戻す THEN document.visibilityState === 'visible'を検出して時間計測を再開する
5. WHEN ユーザーアクティビティを検出する THEN mouse, keyboard, scrollイベントを監視し、30秒間非アクティブな場合は計測を一時停止する
6. WHEN 非アクティブ時間を除外する THEN 設定可能な閾値（デフォルト30秒）以上の非アクティブ時間を自動的に計測から除外する
7. WHEN アダプティブ追跡間隔を適用する THEN アクティブ時は5秒間隔、非アクティブ検出時は30秒間隔で追跡頻度を調整する

### Requirement 2

**User Story:** ユーザーとして、ドメインごとの閲覧時間を確認することで、どのサイトに最も時間を費やしているかを把握したい

#### Acceptance Criteria

1. WHEN システムが時間を計測する THEN ドメイン名（例：youtube.com、twitter.com）ごとに時間を集計する
2. WHEN ユーザーが統計を確認する THEN ドメインごとの合計閲覧時間が表示される
3. WHEN 同一ドメインの異なるページを閲覧する THEN 時間は同一ドメインとして合算される

### Requirement 3

**User Story:** ユーザーとして、特定のURLパターンごとの閲覧時間を確認することで、より詳細な時間使用状況を把握したい

#### Acceptance Criteria

1. WHEN システムが時間を計測する THEN URL パスの大まかなパターン（例：/watch、/search）ごとに時間を分類する
2. WHEN ユーザーが詳細統計を確認する THEN ドメイン内でのURLパターン別時間が表示される
3. WHEN 動的なURLパラメータがある THEN システムは基本パスのみを抽出して分類する

### Requirement 4

**User Story:** ユーザーとして、1日の時間使用状況をまとめて確認することで、その日の時間の使い方を振り返りたい

#### Acceptance Criteria

1. WHEN ユーザーが統計画面を開く THEN 当日の全ドメインの閲覧時間が一覧表示される
2. WHEN 日付が変わる THEN システムは新しい日の計測を開始し、前日のデータは保持される
3. WHEN ユーザーが過去の日付を選択する THEN その日の閲覧時間統計が表示される
4. WHEN 閲覧時間が長いサイト順に並び替える THEN ユーザーは時間を最も消費しているサイトを素早く特定できる

### Requirement 5

**User Story:** ユーザーとして、時間の無駄遣いを視覚的に理解することで、行動変容のきっかけを得たい

#### Acceptance Criteria

1. WHEN ユーザーが統計を確認する THEN 円グラフまたは棒グラフで時間配分が視覚化される
2. WHEN 特定の閾値を超える閲覧時間がある THEN 警告色やアイコンで注意喚起される
3. WHEN 合計閲覧時間が表示される THEN ユーザーは1日のWeb使用時間の総量を把握できる

### Requirement 6

**User Story:** ユーザーとして、拡張機能の設定をカスタマイズすることで、自分の使用スタイルに合わせて機能を調整したい

#### Acceptance Criteria

1. WHEN ユーザーが設定画面を開く THEN 計測対象外にするドメインを指定できる
2. WHEN ユーザーが時間の閾値を設定する THEN 指定した時間を超えた際に通知が表示される
3. WHEN ユーザーがデータをリセットする THEN 蓄積された時間データを削除できる
4. WHEN ドメイン別時間制限を設定する THEN 個別ドメインまたはバルク設定で日別・曜日別リミットを設定できる
5. WHEN 制限プリセットを選択する THEN 「SNS制限（30分）」「動画制限（2時間）」「学習サイト無制限」等の事前定義設定を適用できる
6. WHEN 緊急時設定を管理する THEN パスワード保護付きの一時制限解除機能の有効/無効を設定できる

### Requirement 7

**User Story:** 開発者として、改善指示に基づく堅牢なChrome拡張機能アーキテクチャを実装することで、高い信頼性と実用性を確保したい

#### Acceptance Criteria

1. WHEN プロジェクト構造を作成する THEN 改善指示に基づく以下のファイル構成を使用する：
```
/src
  /background
    - service-worker.ts        # 永続化強化されたService Worker
    - time-tracker.ts          # 高精度タイムトラッキングシステム
    - limit-manager.ts         # 強化された制限管理システム
    - storage-manager.ts       # データ移行対応ストレージ管理
  /content
    - activity-detector.ts     # ユーザーアクティビティ検出
  /popup
    - popup.ts                 # ポップアップロジック
    - popup.html              # ポップアップUI
  /options
    - options.ts              # 設定画面ロジック
    - options.html            # 設定画面UI
  /utils
    - privacy-protector.ts    # プライバシー保護機能
    - data-migrator.ts        # データ移行システム
    - error-handler.ts        # 強化されたエラーハンドリング
/tests
  - (各コンポーネントのテストファイル)
/docs
  - API-reference.md
  - installation-guide.md
```

2. WHEN Manifest V3制約を考慮する THEN 以下の制約一覧を遵守する：
```
Manifest V3特有の制約:
- Service Worker: 5分間非アクティブで自動停止
- Background Script: 廃止、Service Workerのみ使用可能
- Content Script: 限定的なAPI使用、主要処理はService Workerで実行
- chrome.storage.sync: 102KB制限、1日の書き込み回数制限あり
- chrome.alarms: 最小1分間隔、永続化されるため復帰に使用
- CSP: 'unsafe-eval'使用不可、インラインスクリプト制限
```

3. WHEN Service Worker復帰処理を実装する THEN 以下の具体的なrestoreTrackingState()関数を実装する：
```javascript
async function restoreTrackingState() {
  try {
    // 1. 現在のセッション情報を取得
    const session = await chrome.storage.local.get('timetrack_session_current');
    
    if (session.timetrack_session_current) {
      const lastUpdate = session.timetrack_session_current.lastUpdate;
      const now = Date.now();
      
      // 2. 5分以上経過している場合は破棄
      if (now - lastUpdate > 5 * 60 * 1000) {
        await chrome.storage.local.remove('timetrack_session_current');
        console.log('Session expired, cleared');
        return;
      }
      
      // 3. 有効なセッションの場合は計測を再開
      const activeTab = await chrome.tabs.query({active: true, currentWindow: true});
      if (activeTab[0]) {
        await timeTracker.resumeTracking(activeTab[0]);
        console.log('Session restored successfully');
      }
    }
  } catch (error) {
    // 4. 復帰失敗時のフォールバック
    console.error('Failed to restore tracking state:', error);
    await chrome.storage.local.remove('timetrack_session_current');
    // 新しいセッションを開始
    await timeTracker.startNewSession();
  }
}
```

4. WHEN CSP（Content Security Policy）を設定する THEN 以下の制約を考慮する：
```json
"content_security_policy": {
  "extension_pages": "script-src 'self'; object-src 'self'; style-src 'self' 'unsafe-inline'"
}
```
```
CSP制約と対応:
- グラフライブラリ: Chart.jsをローカルファイルとして配置（CDN使用不可）
- 'unsafe-eval'制限: テンプレートエンジン使用不可、DOM操作で代替
- インラインスクリプト制限: 全てのJSを外部ファイル化
- 外部リソース: アイコン・フォント等も全てローカル配置
```

5. WHEN タブの状態を監視する THEN chrome.tabs APIの`onActivated`, `onUpdated`イベントを使用してタブ切り替えを検知する

6. WHEN データを保存する THEN chrome.storage.local API（10MB制限）を使用し、各キーは最大300KB以下に制限する

7. WHEN 定期的な処理を実行する THEN chrome.alarms APIで以下のアラームを設定する：
   - `timetrack_heartbeat`: 1分間隔、Service Worker復帰用
   - `timetrack_cleanup`: 24時間間隔、古いデータ削除用

### Requirement 8

**User Story:** ユーザーとして、プライバシーが保護された状態で拡張機能を使用することで、安心してデータを蓄積したい

#### Acceptance Criteria

1. WHEN URLデータを保存する THEN ドメイン名と正規化されたパス（最大3階層）のみを保存し、クエリパラメータは除外する
2. WHEN プライバシーモードを選択する THEN 全データをchrome.storage.localのみに保存し、外部送信は一切行わない
3. WHEN 同期モードを選択する THEN 日別集計データのみchrome.storage.syncに保存し、詳細データはローカル保持する
4. WHEN プライベートブラウジングモードを検知する THEN chrome.tabs APIの制限により計測不可として扱い、設定で明示する
5. WHEN URLサニタイゼーションを実行する THEN 正規表現`/[?&](id|token|session|user)=[^&]*/gi`で個人識別情報を自動除去する
6. WHEN 機密サイトリストを管理する THEN 静的リスト（銀行・医療・政府サイト）の月次更新とユーザーカスタム追加機能を提供する
7. WHEN CSP（Content Security Policy）を適用する THEN manifest.jsonで`"content_security_policy": {"extension_pages": "script-src 'self'; object-src 'self'"}`を設定する
8. WHEN フィッシングサイトを検知する THEN Safe Browsing APIとの連携は行わず、ユーザー報告ベースの静的リスト管理のみ実装する

### Requirement 9

**User Story:** ユーザーとして、直感的で使いやすいUIで統計を確認することで、ストレスなく時間使用状況を把握したい

#### Acceptance Criteria

1. WHEN 拡張機能アイコンをクリックする THEN ポップアップで当日の簡易統計が表示される
2. WHEN 詳細統計を確認したい THEN 専用ページで詳細なグラフと表が表示される
3. WHEN 閾値を超過する THEN ブラウザの通知機能で警告が表示される
4. WHEN 長時間使用している THEN 拡張機能アイコンにバッジで累計時間が表示される
5. WHEN グラフを切り替える THEN 円グラフ、棒グラフ、時系列グラフを選択できる
6. WHEN リミット進捗を表示する THEN ポップアップと詳細画面でドメイン別の制限進捗バー（緑→黄→赤）を表示する
7. WHEN リミット到達時の警告を表示する THEN 段階的な視覚効果（バッジ色変更→通知→強制ポップアップ）を実行する
8. WHEN 代替サイト提案を表示する THEN リミット到達時に「学習サイト」「ニュースサイト」等の建設的な代替案を提示する

### Requirement 10

**User Story:** ユーザーとして、パフォーマンスに影響されることなく拡張機能を使用することで、ブラウジング体験を損なわずに計測したい

#### Acceptance Criteria

1. WHEN データを保存する THEN chrome.storage.local上限（10MB）の25%以下を維持し、統一されたデータライフサイクル（詳細7日→集計30日→削除）を適用する

2. WHEN 時間を計測する THEN 5秒間隔で計測し、30秒未満の閲覧は記録しない（パフォーマンス重視）

3. WHEN Service Workerが非アクティブ化される THEN chrome.alarms API（`timetrack_heartbeat`、1分間隔）で復帰し、最後の計測時刻から継続する

4. WHEN パフォーマンス監視を実行する THEN 以下の測定可能な代替指標を主要手段として使用する：
```javascript
class PerformanceMonitor {
  // 主要測定手段：実際に測定可能な指標
  async checkSystemLoad() {
    const tabs = await chrome.tabs.query({});
    const storageUsage = await chrome.storage.local.getBytesInUse();
    
    return {
      tabCount: tabs.length,
      storageUsage: storageUsage,
      isHighLoad: tabs.length > 50 || storageUsage > 2 * 1024 * 1024 // 2MB
    };
  }
  
  // 応答時間ベースの性能判定
  async measureResponseTime(operation, fn) {
    const start = performance.now();
    const result = await fn();
    const end = performance.now();
    
    const responseTime = end - start;
    if (responseTime > 100) { // 100ms以上で警告
      console.warn(`Slow operation: ${operation} took ${responseTime}ms`);
      return { result, slow: true, time: responseTime };
    }
    
    return { result, slow: false, time: responseTime };
  }
  
  // パフォーマンス劣化の具体的判定基準
  isPerformanceDegraded() {
    return this.checkSystemLoad().then(load => ({
      degraded: load.tabCount > 50 || load.storageUsage > 2097152, // 2MB
      reason: load.tabCount > 50 ? 'too_many_tabs' : 'storage_full',
      recommendation: load.tabCount > 50 ? 'reduce_tabs' : 'clean_storage'
    }));
  }
}
```
**重要**: performance.memoryは多くの環境で利用不可のため、代替指標を主要手段とする。

5. WHEN システム負荷が高い THEN 以下の条件で計測間隔を調整する：
   - `navigator.hardwareConcurrency < 4` かつ タブ数 > 20 → 計測間隔を10秒に延長
   - メモリ使用量推定値 > 2MB → 計測間隔を10秒に延長
   - 連続してパフォーマンス警告が5回発生 → 計測間隔を30秒に延長

6. WHEN ストレージ容量が上限の90%に達する THEN 削除優先順位（古い詳細データ→古い集計データ→エラーログ）で自動削除し、ユーザーに通知する

### Requirement 11

**User Story:** ユーザーとして、拡張性のある機能を利用することで、長期的な時間管理と分析を行いたい

#### Acceptance Criteria

1. WHEN 週次レポートを確認する THEN 過去7日間の統計がまとめて表示される（Phase 2実装）
2. WHEN 月次レポートを確認する THEN 過去30日間のトレンドがグラフで表示される（Phase 2実装）
3. WHEN データをエクスポートする THEN CSV形式またはJSON形式でデータをダウンロードできる（Phase 2実装）
4. WHEN 複数デバイスで使用する THEN 限定的な同期機能を利用できる（Phase 3実装、以下の制約あり）：
   - 同期対象：日別集計データのみ（詳細データは同期しない）
   - 容量制限：chrome.storage.sync 102KB制限内で最大30日分の集計データ
   - 書き込み制限：1日の書き込み回数制限を考慮した更新頻度
   - フォールバック：同期失敗時は自動的にローカル専用モードに切替
   - オフライン前提：ネットワーク接続に依存しない基本動作を保証
5. WHEN カテゴリ分類を行う THEN ドメインを「仕事」「娯楽」「学習」などのカテゴリに分類できる（Phase 3実装）

### Requirement 12

**User Story:** 開発者として、chrome.storage制約を考慮した効率的なデータ構造を設計することで、安定したパフォーマンスを実現したい

#### Acceptance Criteria

1. WHEN ストレージキー命名規則を統一する THEN 全てのキーに`timetrack_`プレフィックスを使用し、以下の一覧に従う：
```
データタイプ別キー命名規則:
- timetrack_daily_YYYY-MM-DD: 日別詳細データ
- timetrack_stats_YYYY-MM-DD: 日別集計データ（sync用）
- timetrack_session_current: 現在のアクティブセッション
- timetrack_settings_main: メイン設定データ
- timetrack_limits_today: 当日の制限進捗
- timetrack_index_main: 検索用インデックス
- timetrack_errors_log: エラーログ配列
- timetrack_schema_version: データ構造バージョン
```

2. WHEN 詳細データを保存する THEN 以下の構造で日別分割し、各キー最大300KB以下に制限する：
```json
"timetrack_daily_2024-01-15": {
  "youtube.com": {"_total": 3600, "/watch": 2400, "/": 1200},
  "github.com": {"_total": 1800, "/": 900, "/repo": 900},
  "_metadata": {"version": "1.0", "created": 1705276800000, "size": 245}
}
```

3. WHEN 集計データを保存する THEN chrome.storage.sync用に圧縮された日別集計（最大4KB/日）を保存する：
```json
"timetrack_stats_2024-01-15": {
  "totalTime": 5400,
  "topDomains": [{"d": "youtube.com", "t": 3600}, {"d": "github.com", "t": 1800}],
  "limitViolations": 2
}
```

4. WHEN 現在セッションを管理する THEN 以下の構造で5秒間隔更新する：
```json
"timetrack_session_current": {
  "tabId": 123,
  "domain": "youtube.com",
  "path": "/watch",
  "startTime": 1705276800000,
  "lastUpdate": 1705276805000,
  "accumulated": 300
}
```

5. WHEN データライフサイクルを統一管理する THEN 以下の保持期間ルールを適用する：
   - 詳細データ（timetrack_daily_*）: 7日間保持
   - 集計データ（timetrack_stats_*）: 30日間保持  
   - エラーログ（timetrack_errors_log）: 最大100件保持
   - セッション・設定データ: 永続保持（ユーザー削除まで）

6. WHEN ストレージ容量を監視する THEN 各データタイプの容量制限を以下のように設定する：
   - 詳細データ: 7日 × 300KB = 2.1MB
   - 集計データ: 30日 × 4KB = 120KB
   - 設定・セッション・インデックス: 100KB
   - エラーログ: 200KB
   - 合計上限: 2.5MB（10MBの25%、保守的設定）

### Requirement 13

**User Story:** ユーザーとして、データ操作でエラーが発生した場合でも適切に処理されることで、データ損失なく安定して拡張機能を使用したい

#### Acceptance Criteria

1. WHEN Storage Errorが発生する THEN 以下の統一パターンで処理する：
```javascript
// MVP段階：基本的なtry-catch + リトライのみ
class BasicErrorHandler {
  async handleStorageError(operation, fn) {
    for (let i = 0; i < 3; i++) {
      try {
        return await fn();
      } catch (error) {
        if (i === 2) {
          // 最終リトライ失敗時
          await this.logError('ERROR', `Storage operation failed: ${operation}`, error);
          throw new Error(`Storage operation failed after 3 retries: ${operation}`);
        }
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 100));
      }
    }
  }
}
```

2. WHEN Permission Errorが発生する THEN 以下の代替手段に自動切替する：
```javascript
async handlePermissionError(permission) {
  switch (permission) {
    case 'notifications':
      // アイコン色変更 + ポップアップ内警告に切替
      await chrome.action.setBadgeBackgroundColor({color: '#ff0000'});
      this.showInPopupWarning = true;
      break;
    case 'storage':
      // 読み取り専用モードに移行
      this.readOnlyMode = true;
      break;
    default:
      // 基本機能のみで継続
      this.limitedMode = true;
  }
}
```

3. WHEN Generic Errorが発生する THEN 以下の統一処理を実行する：
```javascript
async handleGenericError(error, context) {
  // エラーログ記録
  await this.logError('ERROR', error.message, {context, stack: error.stack});
  
  // ユーザー通知（非侵入的）
  await chrome.action.setBadgeText({text: '!'});
  
  // 基本機能で継続
  return this.getDefaultValue(context);
}
```

**エラー復旧の成功/失敗判定条件**:
- 成功：3回のリトライ内で操作完了、または代替手段で機能継続
- 失敗：全リトライ失敗かつ代替手段も利用不可、ユーザーに手動対応を案内

### Requirement 14

**User Story:** ユーザーとして、柔軟なデータ削除機能を使用することで、不要なデータを選択的に削除して管理したい

#### Acceptance Criteria

1. WHEN ユーザーが日付範囲を指定してデータ削除する THEN 指定期間のデータのみを削除し、他の期間は保持する
2. WHEN ユーザーが特定ドメインのデータを削除する THEN そのドメインの全期間データを削除し、他ドメインは保持する
3. WHEN ユーザーが全データリセットを実行する THEN 設定を除く全ての使用データを削除し、確認ダイアログを表示する
4. WHEN データ削除が完了する THEN UIの統計表示を即座に更新し、削除されたデータは表示されない
5. WHEN 削除操作が失敗する THEN 元のデータを保持し、「削除に失敗しました」とエラーメッセージを表示する

### Requirement 15

**User Story:** 開発者として、データ構造のバージョン管理を実装することで、将来のアップデートでもデータ互換性を保ちたい

#### Acceptance Criteria

1. WHEN 初回インストール時 THEN `schemaVersion: "1.0"`をストレージに保存する
2. WHEN 拡張機能更新でデータ形式が変更される THEN 新しいschemaVersionと自動マイグレーション処理を実装する
3. WHEN 古いバージョンのデータを検出する THEN 自動的にマイグレーション処理を実行し、新形式に変換する
4. WHEN マイグレーションが失敗する THEN ユーザーに「データ形式の更新に失敗しました。リセットが必要です」と通知する
5. WHEN 未知のschemaVersionを検出する THEN 安全のためデータを読み込まず、拡張機能の更新を促す

### Requirement 16

**User Story:** ユーザーとして、設定変更がUIに即座に反映されることで、直感的に拡張機能をカスタマイズしたい

#### Acceptance Criteria

1. WHEN `settings.defaultChart`を変更する THEN 統計画面の初期表示グラフが即座に切り替わる（Requirement 9.5に対応）
2. WHEN `settings.thresholdMinutes`を変更する THEN 新しい閾値で通知判定が行われる（Requirement 9.3に対応）
3. WHEN `settings.excludedDomains`を更新する THEN 該当ドメインの計測が即座に停止される（Requirement 6.1に対応）
4. WHEN ドメイン別リミットを変更する THEN 新しいリミット値で進捗計算が即座に更新され、UI上の進捗バーに反映される（Requirement 21.2に対応）
5. WHEN 緊急時解除設定を変更する THEN パスワード保護の有効/無効が即座に適用され、制限解除ボタンの表示状態が更新される（Requirement 21.5に対応）
6. WHEN 曜日別リミットを設定する THEN 現在の曜日に基づいて適用されるリミット値が即座に切り替わる（Requirement 21.6に対応）
7. WHEN 設定画面で変更を保存する THEN 全ての関連UI要素が新しい設定値で更新される
8. WHEN 設定の保存に失敗する THEN 変更前の状態に戻し、「設定の保存に失敗しました」とエラーを表示する
##
# Requirement 17

**User Story:** 初回ユーザーとして、拡張機能の使い方を理解し、適切な設定を行うことで、スムーズに利用を開始したい

#### Acceptance Criteria

1. WHEN 初回インストール時 THEN ウェルカム画面で機能説明とプライバシーポリシーを表示する
2. WHEN 初期設定を行う THEN プライバシーモード/同期モードの選択と基本設定をガイドする
3. WHEN 計測開始前 THEN 「計測が開始されました」の通知と統計画面へのアクセス方法を案内する
4. WHEN 初回統計表示時 THEN グラフの見方と設定変更方法をツールチップで説明する
5. WHEN ヘルプが必要な時 THEN 設定画面からFAQとトラブルシューティングにアクセスできる

### Requirement 18

**User Story:** 障害のあるユーザーとして、アクセシブルな方法で拡張機能を使用することで、平等に時間管理機能を利用したい

#### Acceptance Criteria

1. WHEN スクリーンリーダーを使用する THEN 全てのUI要素に適切なaria-labelとroleが設定されている
2. WHEN キーボードのみで操作する THEN Tabキーとエンターキーで全機能にアクセスできる
3. WHEN 色覚に制約がある THEN グラフの色分けに加えてパターンや形状で区別できる
4. WHEN 高コントラストモードを使用する THEN WCAG 2.1 AAレベルのコントラスト比を満たす
5. WHEN 文字サイズを拡大する THEN 200%まで拡大してもレイアウトが崩れない

## 技術的制約と対応策

### Chrome Extension Manifest V3制約
- **Service Worker非永続化**: chrome.alarms APIで定期復帰、状態はstorageに保存
- **Background Script制限**: イベント駆動型に設計変更
- **Content Script制約**: 最小限の使用、主要処理はService Workerで実行

### chrome.storage容量制限
- **Local Storage (10MB)**: 詳細データ7日分 + 圧縮済み古いデータ
- **Sync Storage (102KB)**: 日別集計データ30日分のみ
- **容量監視**: 80%到達時に自動クリーンアップ実行

### プライバシー規制対応
- **GDPR対応**: データ削除権、アクセス権、ポータビリティ権の実装
- **CCPA対応**: カリフォルニア州居住者向けプライバシー通知
- **データ最小化**: 必要最小限のデータのみ収集・保存

## リスク評価と軽減策

### 高リスク
1. **Service Worker強制終了**: chrome.alarms APIによる自動復帰機能
2. **ストレージ容量超過**: 段階的データ削除とユーザー通知
3. **プライバシー規制違反**: 法的レビューと定期監査

### 中リスク
1. **パフォーマンス劣化**: 計測間隔の動的調整機能
2. **データ同期失敗**: プライバシーモードへの自動フォールバック
3. **ブラウザ互換性**: Chrome最新3バージョンのサポート

### 低リスク
1. **UI/UX問題**: ユーザーテストによる継続的改善
2. **設定の複雑さ**: デフォルト設定の最適化とガイド強化#
## Requirement 19

**User Story:** 非英語圏ユーザーとして、母国語で拡張機能を使用することで、理解しやすい形で時間管理を行いたい

#### Acceptance Criteria

1. WHEN 拡張機能を初期化する THEN 主要言語（日本語、英語、中国語簡体字、スペイン語）の翻訳ファイルを動的読み込みする
2. WHEN 日付・時刻を表示する THEN `Intl.DateTimeFormat`を使用して地域設定（navigator.language）に基づいて自動調整する
3. WHEN 数値を表記する THEN `Intl.NumberFormat`を使用して区切り文字を地域に応じて表示する（例：1,000 vs 1.000）
4. WHEN RTL言語（アラビア語等）を検出する THEN CSS `direction: rtl`でレイアウトを自動調整する
5. WHEN 翻訳ファイルを管理する THEN `_locales/{locale}/messages.json`形式でChrome標準i18n APIを使用する
6. WHEN 言語設定を変更する THEN 設定画面で言語選択機能を提供し、即座にUI言語を切り替える

### Requirement 19

**User Story:** 非英語圏ユーザーとして、母国語で拡張機能を使用することで、理解しやすい形で時間管理を行いたい

#### Acceptance Criteria

1. WHEN MVP段階で国際化を実装する THEN 英語のみ対応し、Phase 2で日本語を追加する段階的アプローチを採用する

2. WHEN 翻訳文字列の総数を見積もる THEN 約50文字列程度の範囲で実装する：
   - ポップアップ: 10文字列（合計時間、設定ボタン等）
   - 設定画面: 20文字列（各種設定項目、ボタン等）
   - 通知・エラー: 15文字列（警告、エラーメッセージ等）
   - その他: 5文字列（一般的なラベル等）

3. WHEN 地域設定対応を実装する THEN 対応範囲を以下に限定する：
   - 日付フォーマット: `Intl.DateTimeFormat(navigator.language)`使用
   - 数値フォーマット: 時間表示（1h 30m形式）のみ対応
   - RTL言語対応: Phase 3以降に延期

4. WHEN 翻訳ファイルを管理する THEN `_locales/{locale}/messages.json`形式で以下の構造を使用する：
```json
{
  "popup_total_time": {
    "message": "Total time today: $TIME$",
    "placeholders": {"TIME": {"content": "$1", "example": "2h 30m"}}
  },
  "settings_title": {
    "message": "Time Tracker Settings"
  },
  "error_storage_full": {
    "message": "Storage is full. Please clean old data."
  }
}
```

5. WHEN Phase 2で日本語を追加する THEN 以下の実装スコープで対応する：
   - 基本UI文字列の翻訳（50文字列）
   - 日本語での時間表示（2時間30分形式）
   - 日本語環境での日付表示

### Requirement 20

**User Story:** 開発チームとして、安定した品質の拡張機能を提供するために現実的なテスト戦略を実装したい

#### Acceptance Criteria

1. WHEN Unit Testsを実行する THEN 目標カバレッジを30-40%に設定し、以下の具体的なモック方法を使用する：
```javascript
// Chrome拡張機能特有のAPIモック方法
beforeEach(() => {
  global.chrome = {
    storage: {
      local: {
        get: jest.fn().mockImplementation((keys) => 
          Promise.resolve(typeof keys === 'string' ? {[keys]: null} : {})
        ),
        set: jest.fn().mockResolvedValue(),
        getBytesInUse: jest.fn().mockResolvedValue(1024)
      }
    },
    tabs: {
      query: jest.fn().mockResolvedValue([{id: 1, url: 'https://example.com'}]),
      onActivated: {addListener: jest.fn()},
      onUpdated: {addListener: jest.fn()}
    },
    alarms: {
      create: jest.fn(),
      onAlarm: {addListener: jest.fn()}
    }
  };
});
```

2. WHEN 手動テストケースを実行する THEN 以下のstep-by-stepテストを重視する：
```
手動テスト手順:
1. 拡張機能ロードテスト
   - Chrome拡張機能管理画面で正常にロードされることを確認
   - エラーが表示されないことを確認

2. 基本計測テスト
   - 任意のWebサイトを30秒以上閲覧
   - ポップアップを開いて時間が記録されていることを確認
   - 別のタブに切り替えて前のタブの計測が停止することを確認

3. Service Worker復帰テスト
   - ブラウザを完全に閉じて再起動
   - 計測が正常に継続されることを確認
   - データが保持されていることを確認

4. エラー耐性テスト
   - 拡張機能を無効化→有効化して動作確認
   - 大量のタブ（20個以上）を開いて動作確認
```

3. WHEN E2E Testsを実行する THEN 自動化は後回しにし、主要な動作確認のみ手動で実施する

4. WHEN 各機能の動作確認を行う THEN 以下の実装予想時間で計画する：
   - 基本計測機能: 2-3日
   - ポップアップUI: 1-2日  
   - 設定画面: 2-3日
   - エラーハンドリング: 1-2日
   - Service Worker復帰: 2-3日

### Requirement 21

**User Story:** ユーザーとして、特定のサイト（YouTubeやSNS等）に費やす時間を制限することで、時間の使いすぎを防止し、より健全なWeb利用習慣を身につけたい

#### Acceptance Criteria

1. WHEN ドメイン別リミットを設定する THEN 設定画面で時間・分単位の入力とプリセット選択（SNS制限30分、動画制限2時間等）ができる
2. WHEN リアルタイム監視を実行する THEN 5秒間隔の計測時にリミット進捗をチェックし、`timetrack_limits_progress`に現在状況を保存する
3. WHEN 段階的警告を表示する THEN 80%到達時はバッジ表示、90%到達時はchrome.notifications、100%到達時は強制ポップアップを表示する
4. WHEN リミット超過が継続する THEN 10分間隔でリマインダー通知を表示し、スヌーズ機能（5分、15分、30分）を提供する
5. WHEN 緊急時の一時解除を行う THEN パスワード保護オプション付きで30分間の制限解除機能を提供する
6. WHEN 曜日別リミットを設定する THEN 平日・週末で異なるリミット値を設定し、現在の曜日に基づいて自動適用する
7. WHEN 日付変更時にリセットする THEN 午前0時に全ドメインのリミット進捗をリセットし、新しい日の計測を開始する
8. WHEN 通知権限が拒否される THEN 代替手段として拡張機能アイコンの色変更とポップアップ内警告表示を実行する
9. WHEN データ構造を統合する THEN 以下の形式で既存設定に追加する：
```json
"timetrack_settings": {
  "domainLimits": {
    "youtube.com": {"dailyLimit": 7200, "weekendLimit": 10800, "enabled": true},
    "twitter.com": {"dailyLimit": 1800, "weekendLimit": 3600, "enabled": true}
  },
  "defaultLimit": 3600,
  "warningLevels": [80, 90, 100],
  "emergencyOverride": {"enabled": false, "passwordHash": null}
}
```
10. WHEN リミット履歴を記録する THEN `timetrack_limit_history_YYYY-MM-DD`に超過回数、継続時間、解除回数を保存する

## アーキテクチャ図

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Content       │    │   Service        │    │   chrome.       │
│   Script        │◄──►│   Worker         │◄──►│   storage       │
│                 │    │                  │    │                 │
│ - URL監視       │    │ - 時間計測       │    │ - local (10MB)  │
│ - フォーカス検知│    │ - データ保存     │    │ - sync (102KB)  │
└─────────────────┘    │ - アラーム管理   │    └─────────────────┘
                       └──────────────────┘
                                │
                       ┌────────▼──────────┐
                       │   chrome.tabs     │
                       │                   │
                       │ - タブ切替検知    │
                       │ - アクティブ監視  │
                       └───────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
┌───────▼────────┐    ┌─────────▼────────┐    ┌────────▼────────┐
│   Popup        │    │   Options        │    │   Background    │
│   (統計表示)   │    │   (設定画面)     │    │   (定期処理)    │
│                │    │                  │    │                 │
│ - 簡易統計     │    │ - プライバシー   │    │ - データ削除    │
│ - グラフ表示   │    │ - 閾値設定       │    │ - 容量監視      │
│ - 詳細画面遷移 │    │ - エクスポート   │    │ - エラー処理    │
└────────────────┘    └──────────────────┘    └─────────────────┘
```

## 非機能要件

### 可用性
- **稼働率**: ブラウザ動作時の95%以上（Service Worker制約を考慮した現実的目標）
- **復旧時間**: Service Worker再起動後1分以内に計測再開（chrome.alarms APIによる自動復帰）
- **データ整合性**: ブラウザクラッシュ時のデータ損失5分以内（最後の保存タイミングまで）

### 拡張性
- **ドメイン数**: 500ドメインまで対応（ストレージ制限を考慮）
- **URL数**: 1万URL履歴の管理（7日間の詳細データ）
- **同時タブ数**: 50タブまでの安定動作保証（メモリ制約を考慮）

### 保守性
- **モジュラー設計**: 機能別モジュール分離（計測・保存・表示・設定）
- **設定外部化**: 閾値・期間等の設定値をchrome.storageで管理
- **ログ管理**: 構造化ログ（JSON形式、最大100件）による問題追跡

### 移植性
- **Chromium系対応**: Edge、Brave、Opera等での動作予定（Manifest V3準拠）
- **API依存度**: Chrome固有API使用を最小限に抑制（標準Web API優先）
- **標準準拠**: Web標準API（Performance API、Intl API等）優先使用

## 更新されたリスク管理

### 高リスク（影響度：高、発生確率：中）
| リスク | 影響度 | 確率 | 責任者 | 対応期限 | 軽減策 | 代替案 | 監視指標 |
|--------|--------|------|--------|----------|--------|--------|----------|
| Service Worker強制終了 | 高 | 中 | 開発リーダー | MVP完了前 | chrome.alarms API実装 | 手動再起動機能 | 復帰成功率95%以上 |
| ストレージ容量超過 | 高 | 中 | データ設計者 | Phase2完了前 | 段階的削除機能 | 外部エクスポート | 使用率80%以下維持 |
| プライバシー規制違反 | 高 | 低 | 法務担当 | リリース前 | 法的レビュー実施 | 機能制限版リリース | 規制遵守100% |

### 中リスク（影響度：中、発生確率：中）
| リスク | 影響度 | 確率 | 責任者 | 対応期限 | 軽減策 | 代替案 | 監視指標 |
|--------|--------|------|--------|----------|--------|--------|----------|
| パフォーマンス劣化 | 中 | 中 | 性能担当 | 継続監視 | 動的間隔調整 | 機能無効化オプション | CPU使用率5%以下 |
| データ同期失敗 | 中 | 中 | 同期担当 | Phase3完了前 | 自動フォールバック | ローカル専用モード | 同期成功率90%以上 |
| ブラウザ互換性 | 中 | 低 | QA担当 | 各リリース前 | 自動テスト実装 | 対応ブラウザ限定 | 3バージョン対応維持 |

### 低リスク（影響度：低、発生確率：低）
| リスク | 影響度 | 確率 | 責任者 | 対応期限 | 軽減策 | 代替案 | 監視指標 |
|--------|--------|------|--------|----------|--------|--------|----------|
| UI/UX問題 | 低 | 低 | UX担当 | 継続改善 | ユーザーテスト | フィードバック収集 | 満足度80%以上 |
| 設定の複雑さ | 低 | 低 | 設計担当 | Phase2完了前 | デフォルト最適化 | ウィザード機能 | 設定完了率90%以上 |

## Coding Agent向け実装優先順位

### 🥇 最優先（MVP Core - 2週間目標）
- [ ] manifest.json + 基本ファイル構造作成
- [ ] Service Worker + chrome.tabs監視実装
- [ ] 基本的な時間計測（5秒間隔）実装
- [ ] chrome.storage.local保存機能実装
- [ ] シンプルなポップアップ表示実装
- [ ] 基本エラーハンドリング（4パターン）実装

### 🥈 第2優先（MVP UI - 3週間目標）
- [ ] 設定画面（基本機能のみ）実装
- [ ] 時間制限機能（警告のみ）実装
- [ ] Service Worker復帰機能実装
- [ ] Unit Tests（60%カバレッジ）実装

### 🥉 第3優先（Phase 2 - 4-5週間目標）
- [ ] 詳細統計とグラフ表示実装
- [ ] データエクスポート機能実装
- [ ] 段階的警告システム実装
- [ ] 日本語・英語の国際化実装
- [ ] パフォーマンス監視実装
- [ ] Integration Tests実装

## 実装確認チェックリスト

### MVP完了条件
- [ ] manifest.jsonが有効でChrome拡張機能として動作
- [ ] タブ切り替え時に時間計測が正確に動作
- [ ] ポップアップで当日の時間統計が表示
- [ ] 設定画面でプライバシーモード/同期モード選択可能
- [ ] 1つ以上のドメインで時間制限が動作
- [ ] ブラウザ再起動後にService Workerが正常復帰
- [ ] エラーが発生してもアプリケーション継続動作

### Phase 2完了条件
- [ ] 詳細統計画面でグラフ表示
- [ ] CSV/JSONエクスポート機能
- [ ] 日本語・英語の言語切り替え
- [ ] 14日間のデータ蓄積・表示
- [ ] 段階的警告（80%→90%→100%）

### 技術的注意事項

#### Chrome拡張機能特有の制約
```javascript
// ❌ 避けるべきパターン
localStorage.setItem('data', JSON.stringify(data)); // 使用不可
window.addEventListener('beforeunload', save); // Service Workerで無効

// ✅ 推奨パターン
await chrome.storage.local.set({key: data}); // 非同期必須
chrome.alarms.onAlarm.addListener(callback); // イベント駆動
```

#### デバッグとテスト方法
```javascript
// Service Workerのデバッグ
console.log('Service Worker active:', new Date());
chrome.storage.local.get().then(data => console.log('All data:', data));

// 手動テストケース
// 1. 拡張機能をロード
// 2. 任意のサイトを30秒閲覧
// 3. ポップアップを開いて時間が記録されていることを確認
// 4. ブラウザを再起動して計測が継続することを確認
```### Requirement 22

**User Story:** 開発者として、高精度タイムトラッキングシステムを実装することで、バッテリー消費を最小化しながら正確な時間計測を実現したい

#### Acceptance Criteria

1. WHEN PrecisionTimeTrackerクラスを実装する THEN 以下の必須機能を含める：
```typescript
class PrecisionTimeTracker {
  // ページアクティビティの詳細検出
  setupActivityDetection(): void {
    // mouse, keyboard, scroll events監視
    // 30秒間隔での非アクティブ判定
    // visibilitychange APIとの連携
  }
  
  // 非アクティブ時間の識別と除外
  excludeInactiveTime(threshold: number): void {
    // 設定可能な閾値での非アクティブ時間除外
    // アクティビティログの管理
  }
  
  // バックグラウンドタブでの追跡停止
  handleTabVisibilityChange(): void {
    // Page Visibility APIによる即座の停止/再開
    // タブ間の状態同期
  }
}
```

2. WHEN アクティビティ検出を実装する THEN 以下のイベント監視を行う：
   - `mousemove`, `mousedown`, `mouseup`: マウス操作検出
   - `keydown`, `keyup`: キーボード操作検出  
   - `scroll`, `wheel`: スクロール操作検出
   - `focus`, `blur`: ウィンドウフォーカス検出

3. WHEN 非アクティブ時間を管理する THEN 以下の処理を実行する：
   - 最後のアクティビティから30秒経過で非アクティブ判定
   - 非アクティブ期間中の時間を計測から除外
   - アクティビティ再開時に計測を自動再開

4. WHEN アダプティブ追跡間隔を実装する THEN 以下の動的調整を行う：
   - アクティブ状態: 5秒間隔での高頻度追跡
   - 非アクティブ状態: 30秒間隔での低頻度追跡
   - バッテリー消費を1%/日以下に制限

### Requirement 23

**User Story:** 開発者として、Service Worker永続化とライフサイクル管理を強化することで、予期しない終了に対する耐性を向上させたい

#### Acceptance Criteria

1. WHEN RobustServiceWorkerManagerクラスを実装する THEN 以下の必須機能を含める：
```typescript
class RobustServiceWorkerManager {
  // 永続的な通信チャネルの確立
  establishPersistentConnection(): Promise<void> {
    // Content ScriptとService Worker間の双方向通信
    // 接続状態の監視と自動復旧
  }
  
  // Service Worker復活時の状態復元
  restoreTrackingState(): Promise<void> {
    // 最後の計測状態の復元
    // データ整合性の検証
  }
  
  // 緊急時のデータ保存
  emergencyDataSave(): Promise<void> {
    // Service Worker終了前の緊急データ保存
    // 部分的なセッションデータの保護
  }
}
```

2. WHEN 生存確認機能を実装する THEN 30秒間隔でService Workerの生存確認を行い、応答がない場合は自動復旧を実行する

3. WHEN 双方向通信チャネルを確立する THEN Content ScriptとService Worker間でheartbeat通信を維持し、接続断絶時の自動再接続を実装する

4. WHEN 状態同期メカニズムを実装する THEN タブとService Worker間で計測状態を同期し、不整合発生時の自動修正を行う

### Requirement 24

**User Story:** 開発者として、プライバシー保護とデータ最適化を実装することで、個人情報を保護しながらストレージ効率を向上させたい

#### Acceptance Criteria

1. WHEN PrivacyProtectedTrackerクラスを実装する THEN 以下の必須機能を含める：
```typescript
class PrivacyProtectedTracker {
  // URL情報のサニタイゼーション
  sanitizeTrackingData(url: string): string {
    // 個人情報、認証トークンの自動除去
    // パス情報の汎用化（/user/123 → /user/*）
  }
  
  // センシティブドメインの検出と除外
  isSensitiveDomain(domain: string): boolean {
    // 銀行、医療、政府サイトの自動除外
    // ユーザーカスタム除外リスト
  }
  
  // データの自動圧縮
  compressHistoricalData(olderThanDays: number): Promise<void> {
    // 段階的データ圧縮とアーカイブ
    // ストレージ効率の最適化
  }
}
```

2. WHEN URLサニタイゼーションを実行する THEN 正規表現`/[?&](id|token|session|user|auth|key)=[^&]*/gi`で個人識別情報を自動除去する

3. WHEN センシティブドメイン管理を実装する THEN 静的リスト（銀行・医療・政府サイト）の月次更新とユーザーカスタム追加機能を提供する

4. WHEN データ圧縮を実装する THEN 7日経過後の詳細データを集計データに圧縮し、30日経過後に削除する段階的アーカイブを実行する

### Requirement 25

**User Story:** 開発者として、強化された制限管理システムを実装することで、制限回避を防止し段階的エスカレーション機能を提供したい

#### Acceptance Criteria

1. WHEN EnforcedLimitManagerクラスを実装する THEN 以下の必須機能を含める：
```typescript
class EnforcedLimitManager {
  // 制限超過時のタブブロック
  blockExcessiveTabs(domain: string): Promise<void> {
    // 制限超過時の強制リダイレクト
    // ブロック画面の表示
  }
  
  // 段階的エスカレーション
  escalateWarnings(domain: string, level: number): Promise<void> {
    // 視覚的 → 音声的 → 物理的ブロック
    // 段階的な警告強度の増加
  }
  
  // 緊急オーバーライドの検証
  validateEmergencyOverride(password: string): Promise<boolean> {
    // パスワード保護による一時解除
    // 解除履歴の記録
  }
  
  // 制限回避の検出
  detectEvasionAttempts(): Promise<EvasionReport> {
    // 回避行動パターンの検出
    // 対応策の自動適用
  }
}
```

2. WHEN タブブロック機能を実装する THEN 制限超過時に該当ドメインのタブを専用ブロック画面にリダイレクトし、制限時間経過まで閲覧を防止する

3. WHEN 段階的エスカレーションを実装する THEN 80%でバッジ表示、90%で通知、100%で強制ポップアップ、継続超過でタブブロックの段階的対応を実行する

4. WHEN 制限回避検出を実装する THEN 新しいタブでの同一ドメインアクセス、プライベートモード使用、拡張機能無効化試行を検出し対応する

### Requirement 26

**User Story:** 開発者として、データ移行とバージョニングシステムを実装することで、アップデート時のデータ互換性を保証したい

#### Acceptance Criteria

1. WHEN DataMigrationSystemクラスを実装する THEN 以下の必須機能を含める：
```typescript
class DataMigrationSystem {
  // 自動スキーマ移行
  migrateSchema(fromVersion: string, toVersion: string): Promise<MigrationResult> {
    // バージョン間のデータ構造変換
    // 移行ログの記録
  }
  
  // データバックアップ
  createBackup(): Promise<string> {
    // 移行前の完全バックアップ
    // 復旧用データの保存
  }
  
  // 移行の検証
  validateMigration(): Promise<ValidationResult> {
    // 移行後データの整合性検証
    // エラー検出と報告
  }
}
```

2. WHEN 自動データ移行を実装する THEN 拡張機能更新時にschemaVersionを比較し、必要に応じて自動的にデータ構造を新形式に変換する

3. WHEN バックアップ機能を実装する THEN 移行前に全データの完全バックアップを作成し、移行失敗時の安全な復旧を可能にする

4. WHEN 移行検証を実装する THEN 移行後のデータ整合性を自動検証し、問題検出時は自動的にバックアップからの復旧を実行する

### Requirement 27

**User Story:** 開発者として、セキュリティ実装を詳細化することで、XSS攻撃やCSP違反から拡張機能を保護したい

#### Acceptance Criteria

1. WHEN SecurityManagerクラスを実装する THEN 以下の必須機能を含める：
```typescript
interface SecurityConfig {
  csp: {
    defaultSrc: string[];
    scriptSrc: string[];
    styleSrc: string[];
    connectSrc: string[];
    imgSrc: string[];
  };
  xssProtection: {
    sanitizationRules: SanitizationRule[];
    trustedDomains: string[];
    inputValidation: ValidationRule[];
  };
  encryption: {
    algorithm: 'AES-256-GCM' | 'ChaCha20-Poly1305';
    keyDerivation: 'PBKDF2' | 'Argon2';
    iterations: number;
  };
}

class SecurityManager {
  // CSP違反の検出と対応
  handleCSPViolation(violation: CSPViolationEvent): Promise<void>;
  
  // 入力データの検証とサニタイゼーション
  sanitizeInput(input: string, type: InputType): string;
  
  // 機密データの暗号化
  encryptSensitiveData(data: any): Promise<EncryptedData>;
  
  // セキュリティ監査ログ
  logSecurityEvent(event: SecurityEvent): Promise<void>;
  
  // 定期的なセキュリティスキャン
  performSecurityScan(): Promise<SecurityReport>;
}
```

2. WHEN CSP設定を実装する THEN manifest.jsonで`"content_security_policy": {"extension_pages": "script-src 'self'; object-src 'self'; worker-src 'self'"}`を設定する

3. WHEN XSS防止を実装する THEN DOMPurifyライブラリを使用してHTML入力をサニタイズし、許可されたタグとアトリビュートのみを受け入れる

4. WHEN データ暗号化を実装する THEN AES-256-GCMアルゴリズムを使用して機密データを暗号化し、Web Crypto APIで安全なキー管理を行う

### Requirement 28

**User Story:** 開発者として、データ同期の競合状態を解決することで、複数タブでの同時データ更新時の整合性を保証したい

#### Acceptance Criteria

1. WHEN DataSynchronizerクラスを実装する THEN 以下の必須機能を含める：
```typescript
interface DataSynchronizer {
  // アトミック更新
  atomicUpdate<T>(key: string, updater: (data: T) => T): Promise<void>;
  
  // 分散ロック管理
  acquireLock(resource: string, timeout?: number): Promise<Lock>;
  releaseLock(lockId: string): Promise<void>;
  
  // データ整合性検証
  validateDataIntegrity(): Promise<IntegrityReport>;
  
  // 競合解決
  resolveConflict(conflict: DataConflict): Promise<ConflictResolution>;
  
  // 複数タブ間の状態同期
  syncAcrossTabs(data: SyncData): Promise<void>;
}
```

2. WHEN アトミック更新を実装する THEN chrome.storage操作を分散ロックで保護し、読み取り→更新→書き込みの操作を原子的に実行する

3. WHEN 競合解決を実装する THEN タイムスタンプベースの競合検出と「最後の書き込み優先」戦略で自動解決を行う

4. WHEN データ整合性検証を実装する THEN 定期的にデータの整合性をチェックし、不整合検出時は自動修復を実行する

### Requirement 29

**User Story:** 開発者として、メモリリーク防止とリソース管理を実装することで、長時間稼働時の安定性を確保したい

#### Acceptance Criteria

1. WHEN MemoryLeakPreventionクラスを実装する THEN 以下の必須機能を含める：
```typescript
class MemoryLeakPrevention {
  // イベントリスナー管理
  addManagedEventListener(target: EventTarget, type: string, listener: Function): void;
  removeAllEventListeners(): void;
  
  // タイマー管理
  createManagedTimer(callback: Function, delay: number): TimerId;
  createManagedInterval(callback: Function, interval: number): IntervalId;
  clearAllTimers(): void;
  
  // 循環参照検出
  detectCircularReferences(): Promise<CircularRef[]>;
  breakCircularReferences(): Promise<void>;
  
  // メモリ監視
  monitorMemoryUsage(): Promise<MemoryMetrics>;
  triggerGarbageCollection(): void;
}
```

2. WHEN イベントリスナー管理を実装する THEN 全てのイベントリスナーを追跡し、拡張機能終了時に確実にクリーンアップを実行する

3. WHEN メモリ監視を実装する THEN 1分間隔でメモリ使用量を監視し、1.5MB超過時に自動クリーンアップを実行する

4. WHEN 循環参照検出を実装する THEN オブジェクト参照グラフを分析し、循環参照を検出して自動的に解除する

### Requirement 30

**User Story:** 開発者として、パフォーマンス監視を詳細化することで、バッテリー消費を0.5%/日以下に抑制したい

#### Acceptance Criteria

1. WHEN BatteryOptimizerクラスを実装する THEN 以下の必須機能を含める：
```typescript
class BatteryOptimizer {
  // バッテリー状態監視
  monitorBatteryStatus(): Promise<BatteryStatus>;
  
  // 消費量測定
  measureBatteryImpact(): Promise<BatteryMetrics>;
  
  // 動的最適化
  optimizeBasedOnBatteryLevel(level: number): Promise<void>;
  
  // 低電力モード
  enableLowPowerMode(): Promise<void>;
  disableLowPowerMode(): Promise<void>;
  
  // 電力効率レポート
  generatePowerEfficiencyReport(): Promise<EfficiencyReport>;
}
```

2. WHEN バッテリー監視を実装する THEN Navigator Battery APIを使用してバッテリー状態を監視し、20%以下で低電力モードに自動切替する

3. WHEN 動的最適化を実装する THEN バッテリーレベルに応じて追跡間隔を調整（100%-50%: 5秒、50%-20%: 10秒、20%以下: 30秒）する

4. WHEN 電力効率測定を実装する THEN CPU使用時間とネットワーク通信量からバッテリー消費を推定し、0.5%/日以下を維持する

### Requirement 31

**User Story:** 開発者として、国際化とアクセシビリティ対応を実装することで、グローバルユーザーと障害のあるユーザーに対応したい

#### Acceptance Criteria

1. WHEN InternationalizationManagerクラスを実装する THEN 以下の必須機能を含める：
```typescript
class InternationalizationManager {
  // 言語検出と設定
  detectUserLanguage(): Promise<string>;
  setLanguage(locale: string): Promise<void>;
  
  // 翻訳機能
  translate(key: string, params?: any): string;
  loadTranslations(locale: string): Promise<Translations>;
  
  // 地域別設定
  getRegionalSettings(region: string): Promise<RegionalConfig>;
  
  // プライバシー規制対応
  checkPrivacyCompliance(region: string): Promise<ComplianceStatus>;
}
```

2. WHEN 多言語サポートを実装する THEN 英語、日本語、中国語簡体字、スペイン語、フランス語、ドイツ語の6言語に対応し、RTL言語（アラビア語）も部分対応する

3. WHEN アクセシビリティを実装する THEN WCAG 2.1 AAレベルに準拠し、スクリーンリーダー対応、キーボードナビゲーション、高コントラストモードを提供する

4. WHEN 地域別プライバシー対応を実装する THEN GDPR（EU）、CCPA（カリフォルニア州）、PIPEDA（カナダ）の規制に自動対応する

### Requirement 32

**User Story:** 開発者として、エラー処理の優先度システムを実装することで、重要度に応じた適切な対応を自動化したい

#### Acceptance Criteria

1. WHEN PrioritizedErrorHandlerクラスを実装する THEN 以下の必須機能を含める：
```typescript
enum ErrorPriority {
  CRITICAL = 1,    // データ損失リスク - 即座に対応
  HIGH = 2,        // 機能停止 - 5分以内に対応
  MEDIUM = 3,      // 性能低下 - 1時間以内に対応
  LOW = 4          // UI問題 - 24時間以内に対応
}

class PrioritizedErrorHandler {
  // エラーの自動分類
  classifyError(error: Error): ErrorClassification;
  prioritizeError(error: Error): ErrorPriority;
  
  // 優先度別処理
  handleByPriority(error: Error, priority: ErrorPriority): Promise<void>;
  
  // 自動復旧試行
  attemptAutoRecovery(error: Error): Promise<RecoveryResult>;
  
  // エスカレーション機構
  escalateError(error: Error, attempts: number): Promise<void>;
  
  // 包括的ログ
  logErrorWithContext(error: Error, context: ErrorContext): Promise<void>;
}
```

2. WHEN エラー分類を実装する THEN エラーメッセージとスタックトレースを分析し、自動的に優先度を判定する

3. WHEN 自動復旧を実装する THEN CRITICAL/HIGHエラーに対して3回まで自動復旧を試行し、失敗時はユーザーに通知する

4. WHEN エスカレーション機構を実装する THEN 復旧失敗時は段階的にエスカレーション（ログ→通知→緊急モード→機能停止）を実行する

## パフォーマンス目標（最終改善版）

### 必須達成指標
- **メモリ使用量**: 1.5MB以下（改善）
- **バッテリー影響**: 0.5%以下/日（改善）
- **データ読み込み時間**: 50ms以下（改善）
- **UI応答性**: 16ms以下（60fps保証）
- **エラー復旧時間**: 5秒以下
- **データ整合性**: 99.99%以上

### 追加指標
- **セキュリティスキャン時間**: 100ms以下
- **国際化切り替え時間**: 200ms以下
- **アクセシビリティ対応率**: 100%（WCAG 2.1 AA準拠）
- **メモリリーク発生率**: 0%（24時間連続稼働）
- **データ同期競合解決時間**: 1秒以下

## 実装パターンと
技術的ガイドライン

### 推奨実装パターン

#### データ保存の推奨パターン
```javascript
const saveData = async (key, data) => {
  try {
    await chrome.storage.local.set({ [key]: data });
  } catch (error) {
    await retryWithBackoff(() => chrome.storage.local.set({ [key]: data }));
  }
};

const retryWithBackoff = async (fn, maxRetries = 3) => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 100));
    }
  }
};
```

#### Service Worker復帰パターン
```javascript
// Service Worker (background.js)
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'timetrack_heartbeat') {
    // 計測状態を復元
    restoreTrackingState();
  }
});

// アラーム設定
chrome.alarms.create('timetrack_heartbeat', { delayInMinutes: 1, periodInMinutes: 1 });
```

#### エラーハンドリングパターン
```javascript
const handleStorageError = (error, context) => {
  const errorLog = {
    timestamp: Date.now(),
    level: 'ERROR',
    message: error.message,
    context: context,
    stack: error.stack
  };
  
  // エラーログを保存（失敗しても処理は継続）
  chrome.storage.local.set({ 
    [`timetrack_error_${Date.now()}`]: errorLog 
  }).catch(() => {
    console.error('Failed to save error log:', errorLog);
  });
};
```

### 避けるべき実装パターン

1. **localStorage/sessionStorageの使用**: Chrome拡張機能では非推奨
2. **同期的なchrome.storage呼び出し**: 必ずPromise/callback使用
3. **Service Worker内での大量データ処理**: メモリ制約あり
4. **chrome.tabs.query()の頻繁呼び出し**: パフォーマンス影響

### 段階的実装の依存関係

#### MVP → Phase 2 移行条件
- [ ] 基本計測機能が安定動作（5日間連続エラーなし）
- [ ] データ保存・読み込みが正常動作
- [ ] Service Worker復帰機能が動作
- [ ] 基本的な時間制限機能が動作

#### Phase 2 → Phase 3 移行条件
- [ ] 詳細統計表示が正常動作
- [ ] エラーハンドリングが包括的に実装
- [ ] パフォーマンス目標を達成（メモリ2MB以下、応答1秒以内）
- [ ] 国際化対応が完了

### フィーチャーフラグ管理

```javascript
// 設定での機能有効/無効切り替え
const FEATURE_FLAGS = {
  SYNC_MODE: 'sync_mode_enabled',
  TIME_LIMITS: 'time_limits_enabled',
  NOTIFICATIONS: 'notifications_enabled',
  DETAILED_STATS: 'detailed_stats_enabled'
};

const isFeatureEnabled = async (feature) => {
  const settings = await chrome.storage.local.get('timetrack_settings');
  return settings.timetrack_settings?.featureFlags?.[feature] ?? false;
};
```

**User Story:** 開発者として、必須実装関数のシグネチャが明確に定義されることで、一貫性のある実装を行いたい

#### Acceptance Criteria

1. WHEN 時間計測クラスを実装する THEN 以下のTimeTrackerクラスを実装する：
```javascript
// lib/timeTracker.js - 必須実装関数
class TimeTracker {
  async startTracking(tabId, domain, path) {
    // タブの時間計測を開始
  }
  
  async stopTracking(tabId) {
    // タブの時間計測を停止し、データを保存
  }
  
  async getCurrentSession() {
    // 現在のアクティブセッション情報を取得
  }
  
  async saveSession() {
    // 現在のセッションをストレージに保存
  }
  
  async getDailyStats(date) {
    // 指定日の統計データを取得
  }
}
```

2. WHEN ストレージ管理クラスを実装する THEN 以下のStorageManagerクラスを実装する：
```javascript
// lib/storage.js - 必須実装関数
class StorageManager {
  async saveUsageData(date, domain, timeData) {
    // 使用時間データを保存
  }
  
  async loadUsageData(date) {
    // 指定日の使用時間データを読み込み
  }
  
  async saveSettings(settings) {
    // 設定データを保存
  }
  
  async loadSettings() {
    // 設定データを読み込み
  }
  
  async cleanOldData(retentionDays) {
    // 古いデータを削除
  }
}
```

3. WHEN エラーハンドリングクラスを実装する THEN 以下のErrorHandlerクラスを実装する：
```javascript
// lib/errorHandler.js - 必須実装関数
class ErrorHandler {
  async logError(level, message, context) {
    // エラーログを記録
  }
  
  async retryWithBackoff(fn, maxRetries = 3) {
    // 指数バックオフでリトライ
  }
  
  async handleStorageError(error, operation) {
    // ストレージエラーの処理
  }
}
```

4. WHEN 初期化フローを実装する THEN background.jsで以下の起動シーケンスを実装する：
```javascript
// background.js - 起動シーケンス
chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // 1. デフォルト設定の初期化
    await initializeDefaultSettings();
    // 2. ウェルカム画面の表示
    chrome.tabs.create({url: 'options/options.html?welcome=true'});
    // 3. アラームの設定
    setupAlarms();
  } else if (details.reason === 'update') {
    // データマイグレーション処理
    await migrateData(details.previousVersion);
  }
});

chrome.runtime.onStartup.addListener(async () => {
  // ブラウザ起動時の復帰処理
  await restoreTrackingState();
  setupAlarms();
});
```

5. WHEN ポップアップUIを実装する THEN 以下の基本構造を使用する：
```html
<!-- popup/popup.html の基本構造 -->
<div class="popup-container">
  <header class="popup-header">
    <h1 data-i18n="popup_title">Time Tracker</h1>
    <div class="total-time" id="totalTime">0h 0m</div>
  </header>
  
  <section class="today-stats" id="todayStats">
    <!-- ドメイン別時間リスト -->
  </section>
  
  <section class="limit-progress" id="limitProgress">
    <!-- 制限進捗バー -->
  </section>
  
  <footer class="popup-footer">
    <button id="viewDetails" data-i18n="popup_view_details">View Details</button>
    <button id="settings" data-i18n="popup_settings">Settings</button>
  </footer>
</div>
```### 
Requirement 22

**User Story:** 開発者として、必須実装関数のシグネチャが明確に定義されることで、一貫性のある実装を行いたい

#### Acceptance Criteria

1. WHEN 時間計測クラスを実装する THEN 以下のTimeTrackerクラスを戻り値型定義付きで実装する：
```javascript
// lib/timeTracker.js - 必須実装関数
class TimeTracker {
  /**
   * タブの時間計測を開始
   * @param {number} tabId - Chrome タブID
   * @param {string} domain - ドメイン名（例：youtube.com）
   * @param {string} path - URLパス（例：/watch）
   * @returns {Promise<boolean>} 成功時true
   * @throws {ValidationError} 無効なパラメータ時
   */
  async startTracking(tabId, domain, path) {}
  
  /**
   * タブの時間計測を停止し、データを保存
   * @param {number} tabId - Chrome タブID
   * @returns {Promise<number>} 計測された秒数
   * @throws {StorageError} 保存失敗時
   */
  async stopTracking(tabId) {}
  
  /**
   * 現在のアクティブセッション情報を取得
   * @returns {Promise<Object|null>} {tabId, domain, path, startTime, accumulated}
   */
  async getCurrentSession() {}
  
  /**
   * 現在のセッションをストレージに保存
   * @returns {Promise<void>}
   * @throws {StorageError} 保存失敗時
   */
  async saveSession() {}
  
  /**
   * 指定日の統計データを取得
   * @param {string} date - 日付（YYYY-MM-DD形式）
   * @returns {Promise<Object>} {totalTime: number, domains: Array<{domain: string, time: number}>}
   */
  async getDailyStats(date) {}
  
  /**
   * Service Worker復帰時の計測再開
   * @param {Object} tab - Chrome tab object
   * @returns {Promise<void>}
   */
  async resumeTracking(tab) {}
}
```

2. WHEN ストレージ管理クラスを実装する THEN 以下のStorageManagerクラスをエラーハンドリング付きで実装する：
```javascript
// lib/storage.js - 必須実装関数
class StorageManager {
  /**
   * 使用時間データを保存
   * @param {string} date - 日付（YYYY-MM-DD形式）
   * @param {string} domain - ドメイン名
   * @param {Object} timeData - {path: seconds, ...}
   * @returns {Promise<void>}
   * @throws {StorageError} 容量制限・権限エラー時
   * @throws {ValidationError} データ形式エラー時
   */
  async saveUsageData(date, domain, timeData) {}
  
  /**
   * 指定日の使用時間データを読み込み
   * @param {string} date - 日付（YYYY-MM-DD形式）
   * @returns {Promise<Object>} timetrack_daily_YYYY-MM-DD形式のデータ
   */
  async loadUsageData(date) {}
  
  /**
   * 設定データを保存
   * @param {Object} settings - 設定オブジェクト
   * @returns {Promise<void>}
   * @throws {StorageError} 保存失敗時
   */
  async saveSettings(settings) {}
  
  /**
   * 設定データを読み込み
   * @returns {Promise<Object>} デフォルト値とマージされた設定
   */
  async loadSettings() {}
  
  /**
   * 古いデータを削除
   * @param {number} retentionDays - 保持日数
   * @returns {Promise<number>} 削除されたキー数
   */
  async cleanOldData(retentionDays) {}
}
```

3. WHEN エラーハンドリングクラスを実装する THEN 以下のErrorHandlerクラスを統一エラー処理付きで実装する：
```javascript
// lib/errorHandler.js - 必須実装関数
class ErrorHandler {
  /**
   * エラーログを記録
   * @param {string} level - ERROR|WARN|INFO
   * @param {string} message - エラーメッセージ
   * @param {Object} context - コンテキスト情報
   * @returns {Promise<void>}
   */
  async logError(level, message, context) {}
  
  /**
   * 指数バックオフでリトライ
   * @param {Function} fn - 実行する関数
   * @param {number} maxRetries - 最大リトライ回数
   * @returns {Promise<any>} 関数の戻り値
   * @throws {Error} 全てのリトライが失敗した場合
   */
  async retryWithBackoff(fn, maxRetries = 3) {}
  
  /**
   * ストレージエラーの処理
   * @param {Error} error - 発生したエラー
   * @param {string} operation - 実行していた操作名
   * @returns {Promise<void>}
   */
  async handleStorageError(error, operation) {}
  
  /**
   * chrome.permissions拒否エラーの処理
   * @param {string} permission - 拒否された権限名
   * @returns {Promise<void>}
   */
  async handlePermissionError(permission) {}
  
  /**
   * Network error（同期モード）の処理
   * @param {Error} error - ネットワークエラー
   * @returns {Promise<void>}
   */
  async handleNetworkError(error) {}
}
```

#### Done Definition（各Requirementの完了条件）

**Requirement 1-6 (基本機能)**: 
- [ ] 30秒以上のサイト閲覧で時間が正確に記録される
- [ ] タブ切り替え時に前のタブの計測が停止し、新しいタブの計測が開始される
- [ ] ブラウザ最小化時に計測が一時停止される

**Requirement 7 (技術要件)**:
- [ ] manifest.jsonが有効でChrome拡張機能として正常にロードされる
- [ ] Service Workerが5分後に自動停止し、1分後にアラームで復帰する
- [ ] 全てのファイルがCSP制約に準拠している

**Requirement 12 (データ構造)**:
- [ ] 全てのストレージキーが`timetrack_`プレフィックスで統一されている
- [ ] データ保存時に容量制限（2.5MB）を超えない
- [ ] 7日経過後に古いデータが自動削除される

**Requirement 13 (エラーハンドリング)**:
- [ ] ストレージエラー発生時に3回リトライ後、適切なフォールバック処理が実行される
- [ ] 権限拒否時に代替手段に自動切替される
- [ ] データ破損検出時に正常データのみで動作継続される

## トラブルシューティングガイド

### よくある実装エラーと解決方法

1. **Service Workerが起動しない**
```javascript
// ❌ 問題のあるコード
chrome.runtime.onInstalled.addListener(function() {
  // 同期処理でエラー
});

// ✅ 修正版
chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    await initializeDefaultSettings();
  } catch (error) {
    console.error('Initialization failed:', error);
  }
});
```

2. **chrome.storage.localが動作しない**
```javascript
// ❌ 問題のあるコード
chrome.storage.local.set({key: value}, function() {
  // コールバック地獄
});

// ✅ 修正版
try {
  await chrome.storage.local.set({key: value});
} catch (error) {
  await errorHandler.handleStorageError(error, 'save');
}
```

3. **タブ情報が取得できない**
```javascript
// ❌ 問題のあるコード
const tabs = chrome.tabs.query({active: true});

// ✅ 修正版
const tabs = await chrome.tabs.query({active: true, currentWindow: true});
if (tabs[0]) {
  // タブが存在する場合のみ処理
}
```

### Chrome Developer Toolsでのデバッグ方法

1. **Service Workerのデバッグ**
   - chrome://extensions/ → 拡張機能の「Service Worker」リンクをクリック
   - Console タブでログを確認
   - Sources タブでブレークポイント設定

2. **ストレージの確認**
   - DevTools → Application → Storage → Extension Storage
   - chrome.storage.local と chrome.storage.sync の内容を確認

3. **パフォーマンス監視**
   - DevTools → Performance → Record
   - Memory タブでメモリ使用量を監視

### Extension reload後のデータ整合性確認方法

```javascript
// 開発時のデータ整合性チェック関数
async function validateDataIntegrity() {
  const checks = [];
  
  // 1. 必須キーの存在確認
  const requiredKeys = ['timetrack_settings_main', 'timetrack_schema_version'];
  for (const key of requiredKeys) {
    const data = await chrome.storage.local.get(key);
    checks.push({key, exists: !!data[key]});
  }
  
  // 2. データ形式の検証
  const settings = await chrome.storage.local.get('timetrack_settings_main');
  checks.push({
    key: 'settings_format',
    valid: settings.timetrack_settings_main?.schemaVersion === '1.0'
  });
  
  // 3. 容量使用量の確認
  const bytesInUse = await chrome.storage.local.getBytesInUse();
  checks.push({
    key: 'storage_usage',
    withinLimit: bytesInUse < 2.5 * 1024 * 1024 // 2.5MB
  });
  
  console.table(checks);
  return checks.every(check => check.exists !== false && check.valid !== false && check.withinLimit !== false);
}
```

# データ構造の詳細定義

### データフィールドの型定義と制約

```typescript
// 型定義（実装時の参考用）
interface TimeTrackingData {
  // 必須フィールド
  domain: string;           // 最大253文字（DNS制限）
  _total: number;          // 秒数、0以上の整数
  
  // オプショナルフィールド
  [path: string]: number;  // URLパス別時間、0以上の整数
}

interface SessionData {
  tabId: number;           // Chrome タブID、正の整数
  domain: string;          // 必須、最大253文字
  path: string;            // 必須、最大2048文字（URL制限）
  startTime: number;       // Unix timestamp（ms）、必須
  lastUpdate: number;      // Unix timestamp（ms）、必須
  accumulated: number;     // 秒数、0以上の整数
}

interface SettingsData {
  schemaVersion: string;   // 必須、"1.0"固定
  mode: 'privacy' | 'sync'; // 必須、列挙値
  excludedDomains: string[]; // 配列、最大100要素
  thresholdMinutes: number;  // 正の整数、1-1440（24時間）
  retentionDays: number;     // 正の整数、1-365
  // その他のフィールドはオプショナル
}
```

### データサイズ制限と検証ルール

```javascript
// データ検証関数の実装例
class DataValidator {
  validateUsageData(data) {
    // 必須フィールドチェック
    if (!data.domain || typeof data._total !== 'number') {
      throw new ValidationError('Missing required fields');
    }
    
    // サイズ制限チェック
    if (data.domain.length > 253) {
      throw new ValidationError('Domain name too long');
    }
    
    // 数値範囲チェック
    if (data._total < 0 || data._total > 86400) { // 1日以内
      throw new ValidationError('Invalid total time');
    }
    
    return true;
  }
  
  validateStorageSize(key, data) {
    const serialized = JSON.stringify(data);
    if (serialized.length > 300 * 1024) { // 300KB制限
      throw new ValidationError(`Data too large for key ${key}`);
    }
    return true;
  }
}
```

## UI実装ガイド

### 完全なHTML構造サンプル

```html
<!-- popup/popup.html -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="popup.css">
</head>
<body class="popup-body">
  <div class="popup-container">
    <header class="popup-header">
      <h1 class="popup-title" data-i18n="popup_title">Time Tracker</h1>
      <div class="total-time" id="totalTime" aria-label="Total time today">0h 0m</div>
    </header>
    
    <main class="popup-main">
      <section class="today-stats" id="todayStats" aria-label="Today's statistics">
        <h2 class="section-title" data-i18n="popup_today_stats">Today's Usage</h2>
        <ul class="domain-list" id="domainList" role="list">
          <!-- 動的に生成される -->
        </ul>
      </section>
      
      <section class="limit-progress" id="limitProgress" aria-label="Time limit progress">
        <h2 class="section-title" data-i18n="popup_limits">Time Limits</h2>
        <div class="progress-list" id="progressList">
          <!-- 動的に生成される -->
        </div>
      </section>
    </main>
    
    <footer class="popup-footer">
      <button id="viewDetails" class="btn btn-secondary" data-i18n="popup_view_details">
        View Details
      </button>
      <button id="settings" class="btn btn-primary" data-i18n="popup_settings">
        Settings
      </button>
    </footer>
  </div>
  <script src="popup.js"></script>
</body>
</html>
```

```html
<!-- options/options.html -->
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title data-i18n="options_title">Time Tracker Settings</title>
  <link rel="stylesheet" href="options.css">
</head>
<body class="options-body">
  <div class="options-container">
    <header class="options-header">
      <h1 data-i18n="options_title">Time Tracker Settings</h1>
    </header>
    
    <main class="options-main">
      <section class="settings-section">
        <h2 data-i18n="settings_general">General Settings</h2>
        
        <div class="setting-item">
          <label for="privacyMode" data-i18n="settings_privacy_mode">Privacy Mode</label>
          <select id="privacyMode" class="setting-select">
            <option value="privacy" data-i18n="settings_privacy_local">Local Only</option>
            <option value="sync" data-i18n="settings_privacy_sync">Sync Across Devices</option>
          </select>
        </div>
        
        <div class="setting-item">
          <label for="retentionDays" data-i18n="settings_retention">Data Retention (days)</label>
          <input type="number" id="retentionDays" class="setting-input" min="1" max="365" value="7">
        </div>
      </section>
      
      <section class="settings-section">
        <h2 data-i18n="settings_limits">Time Limits</h2>
        <div id="domainLimits" class="domain-limits">
          <!-- 動的に生成される -->
        </div>
        <button id="addLimit" class="btn btn-secondary" data-i18n="settings_add_limit">
          Add Domain Limit
        </button>
      </section>
    </main>
    
    <footer class="options-footer">
      <button id="saveSettings" class="btn btn-primary" data-i18n="settings_save">
        Save Settings
      </button>
      <button id="resetData" class="btn btn-danger" data-i18n="settings_reset">
        Reset All Data
      </button>
    </footer>
  </div>
  <script src="options.js"></script>
</body>
</html>
```

### CSS命名規則（BEM）

```css
/* popup.css */
.popup-body {
  width: 350px;
  min-height: 400px;
  margin: 0;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.popup-container {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.popup-header {
  padding: 16px;
  border-bottom: 1px solid #e0e0e0;
  background-color: #f5f5f5;
}

.popup-title {
  margin: 0 0 8px 0;
  font-size: 18px;
  font-weight: 600;
}

.total-time {
  font-size: 24px;
  font-weight: 700;
  color: #1976d2;
}

.popup-main {
  flex: 1;
  padding: 16px;
  overflow-y: auto;
}

.section-title {
  margin: 0 0 12px 0;
  font-size: 14px;
  font-weight: 600;
  color: #666;
}

.domain-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.domain-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  font-size: 14px;
  cursor: pointer;
  transition: background-color 0.2s;
}

.btn-primary {
  background-color: #1976d2;
  color: white;
}

.btn-secondary {
  background-color: #f5f5f5;
  color: #333;
}
```

### アクセシビリティ要件（WCAG 2.1 AA準拠）

```html
<!-- アクセシビリティ対応の具体例 -->
<div class="progress-bar" role="progressbar" 
     aria-valuenow="75" aria-valuemin="0" aria-valuemax="100"
     aria-label="YouTube usage: 75% of daily limit">
  <div class="progress-fill" style="width: 75%"></div>
</div>

<button id="deleteData" class="btn btn-danger" 
        aria-describedby="deleteWarning"
        data-i18n="settings_delete">Delete Data</button>
<div id="deleteWarning" class="sr-only" data-i18n="settings_delete_warning">
  This action cannot be undone
</div>
```

## 段階的実装計画の詳細化

### 機能依存関係と実装順序

```
実装順序（ブロッキング依存関係）:
1. manifest.json + 基本ファイル構造 [1日]
   ↓ (必須)
2. chrome.storage基本操作 [1日]
   ↓ (必須)
3. Service Worker + chrome.tabs監視 [2-3日]
   ↓ (必須)
4. 基本時間計測ロジック [2-3日]
   ↓ (必須)
5. ポップアップUI（基本表示のみ） [1-2日]

並行実装可能:
- エラーハンドリング基盤 [1-2日]
- 設定画面の基本構造 [1-2日]
- アイコン・CSS作成 [1日]

Phase 2（Phase 1完了後）:
6. 時間制限機能 [2-3日]
7. 詳細統計画面 [2-3日]
8. データエクスポート [1-2日]
9. 日本語対応 [1-2日]
```

### 各機能の実装予想時間と前提条件

```
機能別実装時間:
- manifest.json作成: 0.5日（前提：Chrome拡張機能の基本知識）
- Service Worker基盤: 2日（前提：JavaScript async/await理解）
- chrome.tabs監視: 1日（前提：Service Worker完成）
- 時間計測ロジック: 2日（前提：chrome.tabs監視完成）
- ポップアップUI: 2日（前提：時間計測ロジック完成）
- 設定画面: 3日（前提：ポップアップUI完成）
- エラーハンドリング: 2日（前提：基本機能完成）
- Service Worker復帰: 2日（前提：chrome.alarms理解）
- 時間制限機能: 3日（前提：設定画面完成）
- 国際化対応: 2日（前提：UI完成）
```

## 開発者向けセットアップガイド

### 必要な開発ツール

```
必須ツール:
- Chrome Browser（最新版）
- テキストエディタ（VS Code推奨）
- Git（バージョン管理用）

推奨ツール:
- Chrome Extension Developer Tools
- JSON Formatter（設定ファイル編集用）
- Live Server（開発時のファイル監視用）

VS Code拡張機能:
- Chrome Extension Development
- JSON Tools
- JavaScript (ES6) code snippets
```

### ローカル開発環境でのデバッグ方法

```
デバッグ手順:
1. Chrome拡張機能の開発者モード有効化
   - chrome://extensions/ にアクセス
   - 右上の「開発者モード」をON

2. 拡張機能のロード
   - 「パッケージ化されていない拡張機能を読み込む」をクリック
   - プロジェクトフォルダを選択

3. Service Workerのデバッグ
   - 拡張機能一覧で「Service Worker」リンクをクリック
   - DevToolsが開き、console.logやブレークポイントが使用可能

4. ポップアップのデバッグ
   - 拡張機能アイコンを右クリック
   - 「ポップアップを検証」を選択

5. ストレージの確認
   - DevTools → Application → Storage → Extension Storage
   - chrome.storage.localとsyncの内容を確認可能
```

### 拡張機能のリロード・初期化方法

```javascript
// 開発時のデータ初期化スクリプト
async function resetExtensionData() {
  // 全データ削除
  await chrome.storage.local.clear();
  await chrome.storage.sync.clear();
  
  // デフォルト設定の再初期化
  await initializeDefaultSettings();
  
  console.log('Extension data reset complete');
}

// 開発時のデータ確認スクリプト
async function debugExtensionData() {
  const localData = await chrome.storage.local.get();
  const syncData = await chrome.storage.sync.get();
  
  console.log('Local Storage:', localData);
  console.log('Sync Storage:', syncData);
  
  const bytesUsed = await chrome.storage.local.getBytesInUse();
  console.log('Storage Usage:', bytesUsed, 'bytes');
}
```
