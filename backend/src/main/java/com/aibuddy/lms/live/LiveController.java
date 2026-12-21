package com.aibuddy.lms.live;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.aibuddy.lms.identity.IdentitySecurity.SessionIdentity;

@RestController
@RequestMapping("/api/v1")
class LiveController {
    private static final String TEACHER = "/teacher/courses/{course}/live";
    private static final String STUDENT = "/student/courses/{course}/live";
    record Host(@NotBlank @Size(max=254) @Pattern(regexp="[A-Za-z0-9_.+@-]+") String zoomUser) {}

    private final LiveLectures lectures;

    LiveController(LiveLectures lectures) {
        this.lectures = lectures;
    }

    @GetMapping(TEACHER)
    List<LiveLectures.Lecture> teaching(@PathVariable long course, @AuthenticationPrincipal SessionIdentity teacher) {
        return lectures.list(course, teacher.id(), true);
    }

    @GetMapping("/teacher/live/lectures")
    List<LiveLectures.TeachingSchedule> teachingSchedule(@AuthenticationPrincipal SessionIdentity teacher,
                                                         @RequestParam(defaultValue="0") long course,
                                                         @RequestParam(defaultValue="0") long before) {
        return lectures.teachingSchedule(teacher.id(), course, before);
    }

    @GetMapping(TEACHER + "/{id}")
    LiveLectures.Lecture teachingLecture(@PathVariable long course, @PathVariable long id,
                                         @AuthenticationPrincipal SessionIdentity teacher) {
        return lectures.teachingLecture(course, id, teacher.id());
    }

    @PostMapping(TEACHER)
    LiveLectures.Lecture schedule(@PathVariable long course, @AuthenticationPrincipal SessionIdentity teacher,
                                  @Valid @RequestBody LiveLectures.Draft input) {
        return lectures.schedule(course, teacher.id(), input);
    }

    @GetMapping({TEACHER + "/slots", "/admin/courses/{course}/live/slots"})
    List<LiveLectures.Slot> slots(@PathVariable long course,@AuthenticationPrincipal SessionIdentity actor,
                                  @RequestParam java.time.Instant start,@RequestParam(defaultValue="0") long exclude) {
        return lectures.slots(course,actor.id(),start,exclude);
    }

    @GetMapping(TEACHER + "/{id}/manage")
    LiveLectures.ManagedLecture manage(@PathVariable long course,@PathVariable long id,
                                        @AuthenticationPrincipal SessionIdentity teacher) {
        return lectures.managed(course,id,teacher.id(),true,false);
    }

    @PutMapping(TEACHER + "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void edit(@PathVariable long course,@PathVariable long id,@AuthenticationPrincipal SessionIdentity teacher,
              @Valid @RequestBody LiveLectures.Draft input,@RequestParam(required=false) Long revision) {
        lectures.edit(course,id,teacher.id(),true,new LiveLectures.AdminDraft(teacher.id(),input),revision);
    }

    @DeleteMapping(TEACHER + "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void cancel(@PathVariable long course,@PathVariable long id,@AuthenticationPrincipal SessionIdentity teacher,
                @RequestParam(required=false) Long revision) {
        lectures.cancel(course,id,teacher.id(),true,revision);
    }

    @GetMapping(STUDENT + "/{id}")
    LiveLectures.Lecture details(@PathVariable long course,@PathVariable long id,
                                 @AuthenticationPrincipal SessionIdentity student) {
        return lectures.studentLecture(course,id,student.id());
    }

    @GetMapping(STUDENT)
    List<LiveLectures.Lecture> learning(@PathVariable long course, @AuthenticationPrincipal SessionIdentity student) {
        return lectures.list(course, student.id(), false);
    }

    @PostMapping("/admin/courses/{course}/live")
    LiveLectures.Lecture adminSchedule(@PathVariable long course,@AuthenticationPrincipal SessionIdentity admin,
                                      @Valid @RequestBody LiveLectures.AdminDraft input) {
        return lectures.adminSchedule(course,admin.id(),input);
    }

    @GetMapping("/admin/courses/{course}/live/{id}")
    LiveLectures.ManagedLecture adminLecture(@PathVariable long course,@PathVariable long id,
                                              @AuthenticationPrincipal SessionIdentity admin) {
        return lectures.managed(course,id,admin.id(),false,false);
    }

    @PutMapping("/admin/courses/{course}/live/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void adminEdit(@PathVariable long course,@PathVariable long id,@AuthenticationPrincipal SessionIdentity admin,
                   @Valid @RequestBody LiveLectures.AdminDraft input, @RequestParam(required=false) Long revision) {
        lectures.edit(course,id,admin.id(),false,input,revision);
    }

    @DeleteMapping("/admin/courses/{course}/live/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void adminRemove(@PathVariable long course,@PathVariable long id,@AuthenticationPrincipal SessionIdentity admin,
                     @RequestParam(required=false) Long revision) {
        lectures.cancel(course,id,admin.id(),false,revision);
    }

    @GetMapping("/admin/courses/{course}/live")
    List<LiveLectures.Lecture> adminLectures(@PathVariable long course,@AuthenticationPrincipal SessionIdentity admin) {
        return lectures.adminList(course,admin.id());
    }

    @GetMapping("/admin/courses/{course}/live/hosts")
    List<LiveLectures.HostChoice> activeHosts(@PathVariable long course,@AuthenticationPrincipal SessionIdentity admin) {
        return lectures.activeHosts(course,admin.id());
    }

    @GetMapping("/{scope:student|teacher|admin}/attendance/lectures")
    List<LiveLectures.AttendanceLecture> attendanceLectures(@PathVariable String scope,
                                                          @AuthenticationPrincipal SessionIdentity actor,
                                                          @RequestParam(defaultValue="0") @jakarta.validation.constraints.Min(0) int page,
                                                          @RequestParam(defaultValue="0") @jakarta.validation.constraints.Min(0) long course) {
        return lectures.attendanceLectures(scope, actor.id(), page, course);
    }

    @PostMapping(TEACHER + "/{id}/host")
    LiveLectures.Link host(@PathVariable long course, @PathVariable long id,
                           @AuthenticationPrincipal SessionIdentity teacher) {
        return lectures.host(course, id, teacher.id());
    }

    @GetMapping(STUDENT + "/{id}/join")
    LiveLectures.Link join(@PathVariable long course, @PathVariable long id,
                           @AuthenticationPrincipal SessionIdentity student) {
        return lectures.join(course, id, student.id());
    }

    @PutMapping("/admin/teachers/{id}/zoom-host")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void hostMapping(@PathVariable long id, @Valid @RequestBody Host input) {
        lectures.mapHost(id, input.zoomUser());
    }
}
