# Crear y descargar el instalador de MiCRM para Windows

Esta guía usa GitHub Actions para compilar el instalador NSIS de MiCRM en Windows. El resultado solo se considera listo cuando la ejecución termina correctamente y el instalador se prueba en un equipo Windows.

## 1. Subir el proyecto a GitHub

1. Crea un repositorio en GitHub. Puedes marcarlo privado.
2. Sube el contenido completo de la carpeta del proyecto `micrm`, incluida la carpeta `.github/workflows`.
3. No subas claves de Gemini o NVIDIA, bases de datos personales, copias de seguridad ni archivos `.env`.
4. En GitHub abre **Actions** y habilita las acciones del repositorio si GitHub lo solicita.

El flujo está en `.github/workflows/build-windows.yml`. Se puede iniciar desde **Actions → Build MiCRM for Windows → Run workflow**, o al publicar una etiqueta cuyo nombre empiece con `v`.

## 2. Descargar el instalador

1. Abre la ejecución más reciente de **Build MiCRM for Windows**.
2. Espera a que terminen las pruebas y la compilación.
3. En **Artifacts**, descarga `MiCRM-Windows-Installer`.
4. Extrae el ZIP. El instalador tendrá un nombre parecido a `MiCRM-Setup-0.1.0.exe`.

El artefacto de Actions se conserva 30 días. Guarda una copia del instalador si quieres conservar esa versión.

## 3. Instalar MiCRM

1. Ejecuta `MiCRM-Setup-*.exe` en el PC con Windows.
2. Sigue el asistente y elige la carpeta del programa.
3. Abre MiCRM desde el acceso directo del menú Inicio o del escritorio.
4. Conecta el proveedor de IA desde **Ajustes → Inteligencia artificial** y prueba la conexión.

El instalador NSIS está configurado para no borrar los datos de la aplicación durante la desinstalación. Aun así, antes de actualizar o desinstalar, crea una copia de seguridad desde MiCRM y verifica que puedas verla en **Almacenamiento**.

## Seguridad y verificación

- La compilación de GitHub no firma digitalmente el instalador. Windows puede mostrar una advertencia de editor desconocido.
- Prueba instalación, inicio, creación de datos, actualización y desinstalación en Windows antes de usarlo con datos importantes.
- Las claves de IA deben introducirse en la aplicación; nunca las escribas en el código ni las subas al repositorio.
- La ejecución verde confirma que el flujo compiló el instalador y pasó las pruebas automatizadas; no sustituye una prueba manual de instalación en Windows.
