// The upload form: files dropped anywhere on the drop zone fill the file field, the chosen names are listed, and
// the button says the files are being read while they upload.
export class UploadForm {
  constructor({ document }) {
    this.document = document;
  }

  start() {
    this.form = this.document.querySelector('[data-upload]');
    this.input = this.document.getElementById('files');
    const zone = this.document.querySelector('[data-drop]');
    zone.addEventListener('dragover', (event) => this.onDragOver(event, zone));
    zone.addEventListener('dragleave', () => zone.classList.remove('over'));
    zone.addEventListener('drop', (event) => this.onDrop(event, zone));
    this.input.addEventListener('change', () => this.listChosen());
    this.form.addEventListener('submit', () => this.showBusy());
  }

  onDragOver(event, zone) {
    event.preventDefault();
    zone.classList.add('over');
  }

  onDrop(event, zone) {
    event.preventDefault();
    zone.classList.remove('over');
    this.input.files = event.dataTransfer.files;
    this.listChosen();
  }

  listChosen() {
    const names = [...this.input.files].map((file) => file.name);
    this.document.getElementById('chosen').textContent = names.join(', ');
  }

  showBusy() {
    const button = this.form.querySelector('button[type=submit]');
    button.disabled = true;
    button.textContent = this.form.dataset.busy;
  }
}
