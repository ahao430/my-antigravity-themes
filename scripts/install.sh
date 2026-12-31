#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
PLUGINS_SRC="${REPO_ROOT}/plugins"
TARGET_DIR="${AGY_PLUGINS_DIR:-${HOME}/.gemini/config/plugins}"

MODE="symlink"
FORCE=0
ACTION="install"
REQUESTED=()

usage() {
  cat <<'EOF'
Usage: ./scripts/install.sh [options] [plugin-name ...]

Install, update, list, or uninstall standalone Antigravity theme plugins
from this repository into ~/.gemini/config/plugins (or $AGY_PLUGINS_DIR).

Options:
  --copy       Copy plugin directories instead of creating symlinks
  --force      Replace existing non-symlink directories at the destination
  --uninstall  Remove installed plugin symlinks/directories from this repo
  --list       List all available theme plugins in plugins/
  -h, --help   Show this help message

Examples:
  ./scripts/install.sh                                   # Symlink all themes
  ./scripts/install.sh hatsune-miku-theme katou-megumi-theme
  ./scripts/install.sh --copy                            # Copy all themes
  ./scripts/install.sh --uninstall hatsune-miku-theme
  ./scripts/install.sh --uninstall                       # Remove all repo themes
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --copy) MODE="copy"; shift ;;
    --force) FORCE=1; shift ;;
    --uninstall) ACTION="uninstall"; shift ;;
    --list) ACTION="list"; shift ;;
    -h|--help) usage; exit 0 ;;
    -*)
      echo "Unknown option: $1" >&2
      usage >&2
      exit 1
      ;;
    *)
      REQUESTED+=("$1")
      shift
      ;;
  esac
done

list_available() {
  local dir name
  for dir in "${PLUGINS_SRC}"/*; do
    [[ -d "${dir}" && -f "${dir}/plugin.json" ]] || continue
    name="$(basename "${dir}")"
    printf '%s\n' "${name}"
  done
}

if [[ "${ACTION}" == "list" ]]; then
  list_available
  exit 0
fi

TARGETS=()
if [[ ${#REQUESTED[@]} -gt 0 ]]; then
  for name in "${REQUESTED[@]}"; do
    if [[ ! -d "${PLUGINS_SRC}/${name}" || ! -f "${PLUGINS_SRC}/${name}/plugin.json" ]]; then
      echo "Error: plugin '${name}' not found under ${PLUGINS_SRC}" >&2
      echo "Run './scripts/install.sh --list' to see available plugins." >&2
      exit 1
    fi
    TARGETS+=("${name}")
  done
else
  while IFS= read -r name; do
    [[ -n "${name}" ]] && TARGETS+=("${name}")
  done < <(list_available)
fi

if [[ ${#TARGETS[@]} -eq 0 ]]; then
  echo "No plugins found under ${PLUGINS_SRC}." >&2
  exit 1
fi

mkdir -p "${TARGET_DIR}"

count=0
for name in "${TARGETS[@]}"; do
  src="${PLUGINS_SRC}/${name}"
  dst="${TARGET_DIR}/${name}"

  if [[ "${ACTION}" == "uninstall" ]]; then
    if [[ -L "${dst}" ]]; then
      resolved="$(readlink "${dst}")"
      if [[ "${resolved}" == "${src}" || "${FORCE}" -eq 1 ]]; then
        rm -f "${dst}"
        echo "Removed symlink: ${dst}"
        count=$((count + 1))
      else
        echo "Skipped ${dst} (points to ${resolved}; use --force to remove)"
      fi
    elif [[ -d "${dst}" ]]; then
      if [[ "${FORCE}" -eq 1 ]]; then
        rm -rf "${dst}"
        echo "Removed directory: ${dst}"
        count=$((count + 1))
      else
        echo "Skipped directory ${dst} (use --force to remove)"
      fi
    else
      echo "Not installed: ${name}"
    fi
    continue
  fi

  # install
  if [[ -L "${dst}" ]]; then
    rm -f "${dst}"
  elif [[ -e "${dst}" ]]; then
    if [[ "${FORCE}" -eq 1 ]]; then
      rm -rf "${dst}"
    else
      echo "Skipped ${name}: ${dst} already exists (use --force to replace)" >&2
      continue
    fi
  fi

  if [[ "${MODE}" == "symlink" ]]; then
    ln -s "${src}" "${dst}"
    echo "Linked: ${name} -> ${src}"
  else
    cp -R "${src}" "${dst}"
    echo "Copied: ${name} -> ${dst}"
  fi
  count=$((count + 1))
done

if [[ "${ACTION}" == "uninstall" ]]; then
  echo "Done. Removed ${count} plugin(s) from ${TARGET_DIR}."
else
  echo "Done. Installed ${count} plugin(s) into ${TARGET_DIR} (mode: ${MODE})."
  if [[ "${MODE}" == "symlink" ]]; then
    echo "Tip: run 'git pull' in ${REPO_ROOT} anytime to update all linked themes."
  fi
fi
