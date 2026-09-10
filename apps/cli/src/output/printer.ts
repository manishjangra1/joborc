/**
 * @jobinn/cli — Printer Implementation (JOBINN-P8-01 ADR-P8-OUT & ADR-P8-PIPE)
 */
import { OutputMode, Printer } from '../types/index.js';
import { colors } from '../ui/themes.js';
import { formatTable, formatKeyValue } from './table.js';
import { formatJson } from './json.js';
import { redactSecrets } from '../errors/format-error.js';
import { getTeachingText } from '../ui/teaching.js';

export interface PrinterOptions {
  mode: OutputMode;
  color?: boolean;
  stdout?: (msg: string) => void;
  stderr?: (msg: string) => void;
}

export class CliPrinter implements Printer {
  public readonly mode: OutputMode;
  private readonly colorEnabled: boolean;
  private readonly writeStdout: (msg: string) => void;
  private readonly writeStderr: (msg: string) => void;

  constructor(options: PrinterOptions) {
    this.mode = options.mode;
    this.colorEnabled = options.color ?? true;
    this.writeStdout = options.stdout ?? ((msg: string) => process.stdout.write(msg + '\n'));
    this.writeStderr = options.stderr ?? ((msg: string) => process.stderr.write(msg + '\n'));
  }

  table(headers: string[], rows: string[][]): void {
    if (this.mode === 'quiet') return;
    if (this.mode === 'json') {
      const objArray = rows.map((r) => {
        const obj: Record<string, string> = {};
        headers.forEach((h, i) => {
          obj[h] = r[i] ?? '';
        });
        return obj;
      });
      this.writeStdout(formatJson(objArray));
      return;
    }
    const text = formatTable(headers, rows, this.colorEnabled);
    if (text) this.writeStdout(text);
  }

  keyValue(pairs: Record<string, unknown>): void {
    if (this.mode === 'quiet') return;
    if (this.mode === 'json') {
      this.writeStdout(formatJson(pairs));
      return;
    }
    const text = formatKeyValue(pairs, this.colorEnabled);
    if (text) this.writeStdout(text);
  }

  json(value: unknown): void {
    this.writeStdout(formatJson(value));
  }

  quiet(line?: string): void {
    if (line !== undefined) {
      this.writeStdout(redactSecrets(String(line)));
    }
  }

  success(message: string): void {
    if (this.mode === 'quiet') return;
    if (this.mode === 'json') return;
    this.writeStdout(`${colors.green('✔', this.colorEnabled)} ${redactSecrets(message)}`);
  }

  warn(message: string): void {
    const formatted = `${colors.yellow('⚠ Warning:', this.colorEnabled)} ${redactSecrets(message)}`;
    this.writeStderr(formatted);
  }

  error(message: string): void {
    const formatted = `${colors.red('✖', this.colorEnabled)} ${redactSecrets(message)}`;
    this.writeStderr(formatted);
  }

  log(message: string): void {
    if (this.mode === 'quiet') return;
    if (this.mode === 'json') return;
    this.writeStdout(redactSecrets(message));
  }

  teaching(metaText?: string): void {
    if (this.mode !== 'table') return;
    if (metaText) {
      this.writeStdout(colors.dim(metaText, this.colorEnabled));
    }
    this.writeStdout(getTeachingText(this.colorEnabled));
  }
}
