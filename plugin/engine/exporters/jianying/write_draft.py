"""按 plan.mjs 生成的草稿计划写出剪映草稿（pyJianYingDraft==0.3.1）。

用法：python3 write_draft.py <计划.json> <草稿根目录>
素材全部复制进 <草稿>/materials/；保存后换上新的草稿 id，再把 draft_content.json 复制为
draft_info.json（macOS 剪映 11.x 读后者）。任一步失败都会删掉本次新建的草稿文件夹。
"""
import json
import os
import shutil
import sys
import uuid
import hashlib

import pyJianYingDraft as draft
from pyJianYingDraft import Timerange, TrackSpec, TrackType
from pyJianYingDraft.exceptions import SegmentOverlap

SUBTITLE_PANEL_Y = -788
SUBTITLE_SIZE = 5
# 双语时最下面一行（英文，字号小一档）留在单行字幕的位置，整行在剪映 80% 安全区线之上；中文上移一行。
BILINGUAL_CHINESE_PANEL_Y = -676
ENGLISH_PANEL_Y = -788
ENGLISH_SIZE = 4


def unique_copy(src: str, dest_dir: str, name: str, taken: set[str]) -> str:
    """复制素材到 dest_dir，重名时加序号。"""
    stem, ext = os.path.splitext(name)
    out, i = name, 2
    while out in taken:
        out, i = f"{stem} ({i}){ext}", i + 1
    taken.add(out)
    return shutil.copy(src, os.path.join(dest_dir, out))


def add(script: draft.ScriptFile, segment: object, track: str | None, what: str) -> None:
    try:
        script.add_segment(segment, track)
    except SegmentOverlap:
        start = segment.target_timerange.start / 1e6
        raise SystemExit(f"{what}在 {start:.2f}s 处与同一条轨上的前一段重叠") from None


def build(plan: dict, draft_dir: str, script: draft.ScriptFile) -> None:
    mdir = os.path.join(draft_dir, "materials")
    os.makedirs(mdir)
    taken = set()

    script.append_track(TrackSpec(TrackType.video))
    for v in plan["video"]:
        material = draft.VideoMaterial(unique_copy(v["file"], mdir, f"{v['name']}.mp4", taken))
        if material.duration + 1 < v["duration"]:
            raise ValueError(f"镜头 {v['name']} 素材时长不足：{material.duration}us，期望 {v['duration']}us")
        # 素材容器与共享切点的微秒取整最多相差1us；保持目标区间，不能静默裁短时间轴。
        source = Timerange(0, min(v["duration"], material.duration))
        add(script, draft.VideoSegment(material, Timerange(v["start"], v["duration"]), source_timerange=source), None, f"镜头 {v['name']} ")

    materials = {}  # 同一文件切成多段时只复制、登记一次素材
    for t in plan["audioTracks"]:
        script.append_track(TrackSpec(TrackType.audio, t["name"]))
        for s in t["segments"]:
            material = materials.get(s["file"])
            if material is None:
                material = materials[s["file"]] = draft.AudioMaterial(unique_copy(s["file"], mdir, os.path.basename(s["file"]), taken))
            duration = min(s["maxDuration"], material.duration - s["sourceStart"])
            if duration <= 0:
                continue
            segment = draft.AudioSegment(material, Timerange(s["start"], duration), source_timerange=Timerange(s["sourceStart"], duration), volume=s["volume"])
            add(script, segment, t["name"], f"音轨「{t['name']}」")

    # 每条字幕只占一行：关闭自动换行。剪映面板的纵坐标是相对位移乘以画布高度。
    chinese_y = BILINGUAL_CHINESE_PANEL_Y if plan.get("subtitleEn") else SUBTITLE_PANEL_Y
    for key, file_name, panel_y, size in (("subtitle", "subtitles.srt", chinese_y, SUBTITLE_SIZE), ("subtitleEn", "subtitles.en.srt", ENGLISH_PANEL_Y, ENGLISH_SIZE)):
        subtitle = plan.get(key)
        if not subtitle:
            continue
        srt_path = os.path.join(draft_dir, file_name)
        with open(srt_path, "w", encoding="utf-8", newline="\n") as file:
            file.write(subtitle["srt"])
        style = draft.TextStyle(size=size, align=1, auto_wrapping=False)
        clip_settings = draft.ClipSettings(transform_y=panel_y / plan["height"])
        script.import_srt(srt_path, track_name=subtitle["name"], text_style=style, clip_settings=clip_settings)


def update_json(file: str, **fields: object) -> None:
    with open(file, encoding="utf-8") as f:
        data = json.load(f)
    with open(file, "w", encoding="utf-8") as f:
        json.dump({**data, **fields}, f, ensure_ascii=False)


def fresh_ids(draft_dir: str, root: str, name: str) -> None:
    """pyJianYingDraft 模板里的草稿 id 是写死的，所有导出的草稿共用一个 id，剪映会按 id 复用缓存的旧时间线：每次换新 id。"""
    new_id = lambda: str(uuid.uuid4()).upper()
    update_json(os.path.join(draft_dir, "draft_content.json"), id=new_id())
    update_json(os.path.join(draft_dir, "draft_meta_info.json"), draft_id=new_id(), draft_name=name, draft_fold_path=draft_dir, draft_root_path=root)


def main() -> None:
    plan_file, root = sys.argv[1], sys.argv[2]
    with open(plan_file, encoding="utf-8") as f:
        plan = json.load(f)
    draft_dir = os.path.join(root, plan["name"])
    script = draft.DraftFolder(root).create_draft(plan["name"], plan["width"], plan["height"], fps=plan["fps"], allow_replace=False)
    try:
        if plan.get("wka_operation"):
            with open(os.path.join(draft_dir, ".wka-owner.json"), "w", encoding="utf-8") as owner:
                json.dump({"operation": plan["wka_operation"]}, owner)
        build(plan, draft_dir, script)
        script.save()
        fresh_ids(draft_dir, root, plan["name"])
        shutil.copy(os.path.join(draft_dir, "draft_content.json"), os.path.join(draft_dir, "draft_info.json"))
        if plan.get("wka_operation"):
            entries = []
            for directory, _, files in os.walk(draft_dir):
                for name in files:
                    file = os.path.join(directory, name)
                    with open(file, "rb") as data:
                        entries.append({"path": os.path.relpath(file, draft_dir), "sha256": hashlib.sha256(data.read()).hexdigest(), "size": os.path.getsize(file)})
            # Node 校验按相对路径排序；完整发布标记不包含自身。
            marker = {"operation": plan["wka_operation"], "signature": plan["wka_signature"], "entries": sorted(entries, key=lambda item: item["path"])}
            temporary = os.path.join(draft_dir, ".wka-complete.part")
            with open(temporary, "w", encoding="utf-8") as data:
                json.dump(marker, data, ensure_ascii=False)
            os.replace(temporary, os.path.join(draft_dir, ".wka-complete.json"))
    except BaseException:
        shutil.rmtree(draft_dir, ignore_errors=True)
        raise


if __name__ == "__main__":
    main()
