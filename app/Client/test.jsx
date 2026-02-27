import * as FileSystem from 'expo-file-system';
import React from 'react';

const expoImgDir = (FileSystem.documentDirectory || '') + 'images/';

export default function Test() {
  const [productImagePath, setProductImagePath] = React.useState(null);
  const [dirHandle, setDirHandle] = React.useState(null);
  const useExpo = !!FileSystem.documentDirectory;

  const ensureImgDirExists = async () => {
    if (useExpo) {
      try {
        const dirInfo = await FileSystem.getInfoAsync(expoImgDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(expoImgDir, { intermediates: true });
        }
      } catch (e) {
        console.error('ensureImgDirExists (expo) error', e);
        throw e;
      }
    } else {
      // Browser fallback using File System Access API
      try {
        if (dirHandle) return dirHandle;
        if (window.showDirectoryPicker) {
          const rootHandle = await window.showDirectoryPicker();
          const imagesHandle = await rootHandle.getDirectoryHandle('images', { create: true });
          setDirHandle(imagesHandle);
          return imagesHandle;
        } else {
          // Not supported: nothing to create, we'll prompt user to save file instead
          return null;
        }
      } catch (e) {
        console.error('ensureImgDirExists (web) error', e);
        throw e;
      }
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    try {
      const imagesHandle = await ensureImgDirExists();

      if (useExpo) {
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const dataUrl = reader.result; // "data:<mime>;base64,AAAA..."
            const base64 = dataUrl.split(',')[1];
            const filePath = expoImgDir + file.name;
            await FileSystem.writeAsStringAsync(filePath, base64, {
              encoding: FileSystem.EncodingType.Base64,
            });
            setProductImagePath(filePath);
            alert('Image saved to: ' + filePath);
          } catch (err) {
            console.error('save error (expo)', err);
            alert('Erreur lors de la sauvegarde de l\'image');
          }
        };
        reader.onerror = (err) => {
          console.error('FileReader error', err);
          alert('Impossible de lire le fichier');
        };
        reader.readAsDataURL(file);
      } else {
        // Browser: try to write into chosen directory via File System Access API
        if (imagesHandle) {
          try {
            const fileHandle = await imagesHandle.getFileHandle(file.name, { create: true });
            const writable = await fileHandle.createWritable();
            // write the file's ArrayBuffer
            const arrayBuffer = await file.arrayBuffer();
            await writable.write(arrayBuffer);
            await writable.close();
            setProductImagePath(`browser://${file.name}`);
            alert('Image saved to chosen directory: ' + file.name);
          } catch (err) {
            console.error('save error (web fs api)', err);
            alert('Erreur lors de la sauvegarde de l\'image dans le dossier sélectionné');
          }
        } else {
          // Fallback: trigger a download so user can save the file manually
          try {
            const url = URL.createObjectURL(file);
            const a = document.createElement('a');
            a.href = url;
            a.download = file.name;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
            setProductImagePath(`download://${file.name}`);
            alert('Téléchargement lancé : enregistrez dans un dossier "images" si souhaité.');
          } catch (err) {
            console.error('save fallback error', err);
            alert('Impossible d\'enregistrer le fichier (aucune API disponible)');
          }
        }
      }
    } catch (err) {
      console.error(err);
      alert('Impossible de créer le dossier ou d\'enregistrer le fichier');
    }
  };

  const handleSaveFromInput = () => {
    if (!productImagePath) alert('Aucune image sélectionnée');
    else alert('Image déjà sauvegardée: ' + productImagePath);
  };

  return (
    <div>
      <input
        type="file"
        name="productImage"
        accept="image/png, image/jpg, image/jpeg"
        className="box"
        onChange={handleFileChange}
      />
      <button type="button" onClick={handleSaveFromInput}>Save</button>
      {productImagePath && <div>Saved: {productImagePath}</div>}
    </div>
  );
}