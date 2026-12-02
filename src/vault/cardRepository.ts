import { App, TFile, normalizePath, stringifyYaml } from "obsidian";
import { Card, ParseResult, cardFileName, fromFrontmatter, toFrontmatter } from "../core/card";

export interface CardEntry {
	file: TFile;
	result: ParseResult;
}

/** Reads and writes cards as markdown notes in one folder. */
export class CardRepository {
	constructor(
		private app: App,
		private getFolder: () => string
	) {}

	async create(card: Card): Promise<TFile> {
		const folder = normalizePath(this.getFolder());
		if (!this.app.vault.getAbstractFileByPath(folder)) {
			await this.app.vault.createFolder(folder);
		}
		const path = normalizePath(folder + "/" + cardFileName(card));
		const content = "---\n" + stringifyYaml(toFrontmatter(card)) + "---\n";
		return this.app.vault.create(path, content);
	}

	read(file: TFile): ParseResult {
		const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
		return fromFrontmatter(fm);
	}

	/** Every note in the cards folder, valid or not, so invalid ones can be reported. */
	list(): CardEntry[] {
		const prefix = normalizePath(this.getFolder()) + "/";
		return this.app.vault
			.getMarkdownFiles()
			.filter((f) => f.path.startsWith(prefix))
			.map((file) => ({ file, result: this.read(file) }));
	}
}
