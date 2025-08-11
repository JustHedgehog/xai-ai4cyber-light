package com.itti.api.api.controller.encoders;

import com.itti.api.api.model.encoder.Encoder;
import com.itti.api.api.service.encoder.EncoderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("api/encoders")
public class EncodersController {

    private final EncoderService encoderService;

    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    public List<Encoder> getAll(){
        return encoderService.getAll();
    }

}
